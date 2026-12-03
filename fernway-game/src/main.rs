mod art;
mod data;
mod state;

use art::{ComicProp, Frond, Logo, Marisol, Pip, Walt};
use data::{DAYS, EXTRAS, Item, Line, Part, total_traps};
use leptos::ev;
use leptos::prelude::*;
use state::{comic_panels, Game, Panel, HINT_POINTS, POINTS, Settings, Stage};
use wasm_bindgen::JsCast;

const SAVE_KEY: &str = "fernway-save-v1";

#[derive(Clone, Copy, PartialEq, Eq)]
enum SettingsDrawer {
    Closed,
    Open,
    ConfirmReset,
}

fn main() {
    // Fetch the story files, then start the game. index.html shows a loading line meanwhile.
    wasm_bindgen_futures::spawn_local(async {
        match load_data().await {
            Ok(raw) => {
                let _ = data::RAW.set(raw);
                if let Some(el) = document().get_element_by_id("loading") {
                    el.remove();
                }
                leptos::mount::mount_to_body(App);
            }
            Err(_) => {
                if let Some(el) = document().get_element_by_id("loading") {
                    el.set_text_content(Some("The game files didn't load. Check your connection and reload the page."));
                }
            }
        }
    });
}

/// Fetches every file in data/ at once and returns their text in DATA_FILES order.
async fn load_data() -> Result<Vec<String>, wasm_bindgen::JsValue> {
    use wasm_bindgen_futures::JsFuture;
    let pending: Vec<_> = data::DATA_FILES
        .iter()
        .map(|name| window().fetch_with_str(&format!("data/{name}.json?v={:x}", data::DATA_VERSION)))
        .collect();
    let mut out = Vec::with_capacity(pending.len());
    for p in pending {
        let resp: web_sys::Response = JsFuture::from(p).await?.dyn_into()?;
        if !resp.ok() {
            return Err(wasm_bindgen::JsValue::from_str("HTTP error"));
        }
        let text = JsFuture::from(resp.text()?).await?;
        out.push(text.as_string().unwrap_or_default());
    }
    Ok(out)
}

// ---------- Browser helpers ----------

fn shuffle(v: &mut Vec<usize>) {
    for i in (1..v.len()).rev() {
        let j = (js_sys::Math::random() * (i + 1) as f64) as usize;
        v.swap(i, j.min(i));
    }
}

fn storage() -> Option<web_sys::Storage> {
    window().local_storage().ok().flatten()
}

fn load() -> Option<Game> {
    let s = storage()?.get_item(SAVE_KEY).ok()??;
    Game::restore(&s)
}

fn save(g: &Game) {
    if let (Some(st), Ok(s)) = (storage(), serde_json::to_string(g)) {
        let _ = st.set_item(SAVE_KEY, &s);
    }
}

/// Replaces the game with a fresh, reshuffled one that keeps `settings` and starts at `stage`.
fn restart(g: &mut Game, plays: u32, settings: Settings, stage: Stage) {
    *g = Game::new(plays, settings, shuffle);
    g.stage = stage;
}

fn focus_by_id(id: &str) {
    if let Some(el) = document().get_element_by_id(id) {
        if let Ok(h) = el.dyn_into::<web_sys::HtmlElement>() {
            let _ = h.focus();
        }
    }
}

/// Announces `done` only once the clipboard Promise resolves, and a failure message if it rejects.
fn copy_text(ctx: Ctx, s: &str, done: &'static str) {
    use wasm_bindgen::{closure::Closure, JsValue};
    let ok = Closure::once(move |_: JsValue| ctx.say(done));
    let fail = Closure::once(move |_: JsValue| ctx.say("Could not copy. Select the text and copy it by hand."));
    let _ = window().navigator().clipboard().write_text(s).then2(&ok, &fail);
    ok.forget();
    fail.forget();
}

// ---------- Shared context ----------

#[derive(Clone, Copy)]
struct Ctx {
    game: RwSignal<Game>,
    announce: RwSignal<String>,
}

impl Ctx {
    fn act(self, f: impl FnOnce(&mut Game) -> String) {
        let mut msg = String::new();
        self.game.update(|g| {
            msg = f(g);
            g.note_guided();
        });
        if !msg.is_empty() {
            self.say(msg);
        }
    }

    /// Announce through the live region. Repeating a message still re-announces.
    fn say(self, msg: impl Into<String>) {
        let msg = msg.into();
        self.announce.update(|a| *a = if *a == msg { format!("{msg}\u{a0}") } else { msg });
    }
}

// ---------- App ----------

#[component]
fn App() -> impl IntoView {
    let start = match load() {
        Some(mut g) => {
            if g.stage != Stage::Title {
                g.resume = Some(g.stage);
                g.stage = Stage::Title;
            }
            g
        }
        None => {
            // The hub's "Play with a guide" link opens /play/?guide=1: a first visit starts
            // the week with the guide on, so the learner doesn't choose twice.
            let mut g = Game::new(0, Settings::default(), shuffle);
            let wants_guide = window().location().search().is_ok_and(|q| q.contains("guide=1"));
            if wants_guide {
                g.settings.guided = true;
                g.stage = Stage::Morning;
            }
            g
        }
    };
    let game = RwSignal::new(start);
    let announce = RwSignal::new(String::new());
    let ctx = Ctx { game, announce };
    let jar_open = RwSignal::new(false);
    let settings_drawer = RwSignal::new(SettingsDrawer::Closed);

    Effect::new(move |_| game.with(save));

    // Move focus to each new screen's heading.
    let key = Memo::new(move |_| game.with(|g| (g.stage, g.day, g.pos)));
    let guided = Memo::new(move |_| game.with(|g| g.settings.guided));
    Effect::new(move |prev: Option<()>| {
        key.track();
        if prev.is_some() {
            request_animation_frame(|| focus_by_id("screen-title"));
            if let Some(intro) = game.with_untracked(guide_intro) {
                announce.update(|a| {
                    a.push_str(" Guide: ");
                    a.push_str(&intro);
                });
            }
        }
    });

    // A and S stamp shortcuts.
    let _ = window_event_listener(ev::keydown, move |e| {
        if e.key() == "Escape" && settings_drawer.get_untracked() != SettingsDrawer::Closed {
            e.prevent_default();
            settings_drawer.set(SettingsDrawer::Closed);
            focus_by_id("settings-toggle");
            return;
        }
        if e.ctrl_key() || e.meta_key() || e.alt_key() || e.repeat() || !game.with_untracked(|g| g.settings.shortcuts) {
            return;
        }
        if let Some(t) = e.target().and_then(|t| t.dyn_into::<web_sys::Element>().ok()) {
            if matches!(t.tag_name().as_str(), "INPUT" | "TEXTAREA" | "SELECT") {
                return;
            }
        }
        if matches!(e.key().as_str(), "g" | "G") && game.with_untracked(|g| g.settings.guided && g.stage != Stage::Title) {
            focus_by_id("guide");
            return;
        }
        if game.with_untracked(|g| g.stage) != Stage::Item {
            return;
        }
        match e.key().as_str() {
            "a" | "A" => ctx.act(|g| g.approve()),
            "s" | "S" => ctx.act(|g| g.send_back()),
            _ => {}
        }
    });

    let status = move || {
        game.with(|g| match g.stage {
            Stage::Title => "Five days. One very keen intern.".to_string(),
            Stage::Finale | Stage::Card => "The week is done.".to_string(),
            _ => format!("{}: {}", DAYS[g.day].name, DAYS[g.day].title),
        })
    };
    let score = move || {
        game.with(|g| match g.stage {
            Stage::Title => None,
            _ => Some(format!("{} of {} points", g.score(), total_traps() as u32 * POINTS)),
        })
    };

    view! {
        <div
            class="app"
            class=("reduce-motion", move || game.with(|g| g.settings.reduced_motion))
            class=("easy-read", move || game.with(|g| g.settings.easy_read))
        >
            <a class="skip-link" href="#main">"Skip to the game"</a>
            {move || (guided.get() && key.get().0 != Stage::Title).then(|| view! {
                <a class="skip-link" href="#guide">{move || if game.with(|g| g.settings.shortcuts) { "Skip to the guide (G)" } else { "Skip to the guide" }}</a>
            })}
            <header class="top">
                <Logo />
                <div class="brand">
                    <h1>"A Week at Fernway"</h1>
                    <p class="status">
                        <span>{status}</span>
                        {move || score().map(|s| view! { <span class="score num">{s}</span> })}
                    </p>
                </div>
                <nav class="tools" aria-label="Game tools">
                    <button
                        type="button"
                        class="tool-btn"
                        aria-expanded=move || jar_open.get().to_string()
                        aria-controls="jar"
                        on:click=move |_| jar_open.update(|o| *o = !*o)
                    >
                        "Jargon Jar"
                    </button>
                    <button
                        type="button"
                        class="tool-btn"
                        id="settings-toggle"
                        aria-expanded=move || (settings_drawer.get() != SettingsDrawer::Closed).to_string()
                        aria-controls="settings"
                        on:click=move |_| settings_drawer.update(|state| {
                            *state = if *state == SettingsDrawer::Closed { SettingsDrawer::Open } else { SettingsDrawer::Closed };
                        })
                    >
                        "Settings"
                    </button>
                </nav>
            </header>
            <JargonJar open=jar_open />
            <SettingsPanel ctx drawer=settings_drawer />
            {move || week_strip(ctx)}
            <main id="main" class="screen">
                {move || {
                    let (stage, _, _) = key.get();
                    let guided = guided.get();
                    let screen = match stage {
                        Stage::Title => title_screen(ctx).into_any(),
                        Stage::Morning => morning_screen(ctx).into_any(),
                        Stage::Signature => signature_screen(ctx).into_any(),
                        Stage::Item => item_screen(ctx, guided).into_any(),
                        Stage::Comic => comic_screen(ctx).into_any(),
                        Stage::Review => review_screen(ctx).into_any(),
                        Stage::Finale => finale_screen(ctx).into_any(),
                        Stage::Card => card_screen(ctx).into_any(),
                    };
                    if guided && !matches!(stage, Stage::Title | Stage::Item) {
                        view! { <div class="with-guide">{screen}{guide_panel(ctx)}</div> }.into_any()
                    } else {
                        screen
                    }
                }}
            </main>
            <p class="sr-only" aria-live="polite" role="status">{move || announce.get()}</p>
            <footer class="foot">
                "Fernway and its staff are fictional. The NSF awards and Spencer Foundation policy are public sources. Game code: MIT. Original story and art: CC BY-SA 4.0."
            </footer>
        </div>
    }
}

// ---------- Panels ----------

#[component]
fn JargonJar(open: RwSignal<bool>) -> impl IntoView {
    view! {
        <section id="jar" class="drawer" hidden=move || !open.get() aria-labelledby="jar-title">
            <h2 id="jar-title">"Jargon Jar"</h2>
            <p>"Tap a term to see what it means."</p>
            <div class="terms">
                {EXTRAS
                    .jargon
                    .iter()
                    .map(|t| {
                        view! {
                            <details>
                                <summary>{t.term.as_str()}</summary>
                                <p>{t.meaning.as_str()}</p>
                            </details>
                        }
                    })
                    .collect_view()}
            </div>
            <button type="button" class="link-btn" on:click=move |_| open.set(false)>"Close the jar"</button>
        </section>
    }
}

#[component]
fn SettingsPanel(ctx: Ctx, drawer: RwSignal<SettingsDrawer>) -> impl IntoView {
    let game = ctx.game;
    let toggle = move |name: &'static str, set: fn(&mut Settings, bool), get: fn(&Settings) -> bool, help: &'static str| {
        let id = format!("set-{}", name.replace(' ', "-").to_lowercase());
        view! {
            <div class="setting">
                <input
                    type="checkbox"
                    id=id.clone()
                    prop:checked=move || game.with(|g| get(&g.settings))
                    on:change=move |e| {
                        let on = event_target_checked(&e);
                        game.update(|g| set(&mut g.settings, on));
                        ctx.say(format!("{name} {}", if on { "on" } else { "off" }));
                    }
                />
                <label for=id>{name}<span class="setting-help">{help}</span></label>
            </div>
        }
    };
    view! {
        <section id="settings" class="drawer" hidden=move || drawer.get() == SettingsDrawer::Closed aria-labelledby="settings-title">
            <h2 id="settings-title">"Settings"</h2>
            {toggle(
                "Reduced motion",
                |s, v| s.reduced_motion = v,
                |s| s.reduced_motion,
                "Animations change instantly, with text instead.",
            )}
            {toggle(
                "Easy-read font",
                |s, v| s.easy_read = v,
                |s| s.easy_read,
                "A plain sans-serif font with wider letter and line spacing.",
            )}
            {toggle(
                "Guided mode",
                |s, v| s.guided = v,
                |s| s.guided,
                "A guide explains each step, the best choice and why.",
            )}
            {toggle(
                "Keyboard shortcuts",
                |s, v| s.shortcuts = v,
                |s| s.shortcuts,
                "When enabled, A approves, S sends back and G jumps to the guide. Turn off if keys trigger by accident.",
            )}
            {toggle(
                "Confident Pip",
                |s, v| s.confident = v,
                |s| s.confident,
                "Frond gives no hints. For replays.",
            )}
            <p class="setting-help">"Your progress saves in this browser only. Nothing is sent anywhere."</p>
            <button
                type="button"
                class="link-btn danger"
                on:click=move |_| {
                    if drawer.get_untracked() == SettingsDrawer::ConfirmReset {
                        game.update(|g| restart(g, 0, g.settings.clone(), Stage::Title));
                        drawer.set(SettingsDrawer::Closed);
                        ctx.say("Progress reset. Back to the title screen.");
                    } else {
                        drawer.set(SettingsDrawer::ConfirmReset);
                        ctx.say("Press Reset again to confirm. This erases your week.");
                    }
                }
            >
                {move || if drawer.get() == SettingsDrawer::ConfirmReset { "Press again to erase your week" } else { "Reset progress" }}
            </button>
            <button type="button" class="link-btn" on:click=move |_| {
                drawer.set(SettingsDrawer::Closed);
                focus_by_id("settings-toggle");
            }>"Close settings"</button>
        </section>
    }
}

// ---------- Small pieces ----------

fn frond(ctx: Ctx) -> impl IntoView {
    let g = ctx.game;
    view! {
        <Frond
            caught=Signal::derive(move || g.with(|g| g.caught()))
            missed=Signal::derive(move || g.with(|g| g.missed()))
            gold=Signal::derive(move || g.with(|g| g.gold_pot()))
        />
    }
}

fn speaker(who: &str, size: u32) -> AnyView {
    match who {
        "Pip" => view! { <Pip size /> }.into_any(),
        "Marisol" => view! { <Marisol size /> }.into_any(),
        "Walt" => view! { <Walt size /> }.into_any(),
        _ => view! { <span class="speaker-icon" aria-hidden="true">"\u{2709}"</span> }.into_any(),
    }
}

fn lines_view(lines: &'static [Line]) -> impl IntoView {
    lines
        .iter()
        .map(|l| {
            view! {
                <div class="line">
                    {speaker(&l.who, 48)}
                    <p>
                        <strong>{l.who.as_str()} ": "</strong>
                        {l.text.as_str()}
                    </p>
                </div>
            }
        })
        .collect_view()
}

fn heading(text: String) -> impl IntoView {
    view! { <h2 id="screen-title" tabindex="-1">{text}</h2> }
}

/// The week as a ruled strip: each day, where you are, and what you caught.
fn week_strip(ctx: Ctx) -> impl IntoView {
    ctx.game.with(|g| {
        let on_week = !matches!(g.stage, Stage::Title | Stage::Finale | Stage::Card);
        on_week.then(|| {
            let days = DAYS
                .iter()
                .enumerate()
                .map(|(d, day)| {
                    let s = g.day_stats(d);
                    let state = if d < g.day || (d == g.day && g.stage == Stage::Review) {
                        "done"
                    } else if d == g.day {
                        "today"
                    } else {
                        "later"
                    };
                    let note = match state {
                        "done" => format!("{} of {} caught", s.caught, s.total),
                        "today" => format!("{} problems to find", s.total),
                        _ => day.title.clone(),
                    };
                    view! {
                        <li class=state aria-current=(state == "today").then_some("step")>
                            <span class="day-name">
                                <span class="day-full">{day.name.as_str()}</span>
                                <span class="day-short" aria-hidden="true">{day.name[..3].to_string()}</span>
                            </span>
                            <span class="day-note">{note}</span>
                        </li>
                    }
                })
                .collect_view();
            view! {
                <nav class="week" aria-label="Your week">
                    <ol>{days}</ol>
                </nav>
            }
        })
    })
}

// ---------- Screens ----------

fn title_screen(ctx: Ctx) -> impl IntoView {
    let game = ctx.game;
    let (resume, day, has_progress) = game.with_untracked(|g| (g.resume, g.day, g.has_progress()));
    let new_week = move |guided: bool| {
        ctx.act(move |g| {
            let plays = if g.has_progress() || g.stage == Stage::Card { g.plays + 1 } else { g.plays };
            let mut settings = g.settings.clone();
            settings.guided = guided;
            restart(g, plays, settings, Stage::Morning);
            if guided {
                "Monday morning, with the guide on. An email from Marisol.".into()
            } else {
                "Monday morning. An email from Marisol.".into()
            }
        })
    };
    let resume_btn = resume.filter(|_| has_progress).map(|s| {
        view! {
            <button
                type="button"
                class="stamp approve"
                on:click=move |_| {
                    ctx.act(move |g| {
                        g.stage = s;
                        g.resume = None;
                        format!("Welcome back. {}", g.where_now())
                    })
                }
            >
                {format!("Continue {}", DAYS[day].name)}
            </button>
        }
    });
    let resuming = resume.is_some() && has_progress;
    // Some(guided): the New week click waiting for confirmation, because it erases progress.
    let pending = RwSignal::new(None::<bool>);
    let start = move |guided: bool| {
        if has_progress {
            pending.set(Some(guided));
            ctx.say("Starting a new week erases your current progress. Confirm or cancel.");
            request_animation_frame(|| focus_by_id("new-week-confirm"));
        } else {
            new_week(guided)
        }
    };
    view! {
        <section class="panel title-screen" aria-labelledby="screen-title">
            {heading("Welcome to Fernway".into())}
            <div class="cast">
                <Pip />
                <Marisol />
                <Walt />
                {frond(ctx)}
            </div>
            <p>
                "You are the new program coordinator at Fernway, a small nonprofit that looks after the River Alder and the people who live along it."
            </p>
            <p>
                "Pip, the AI intern, drafts the week's work. Pip is fast, cheerful and sometimes wrong. Nothing leaves the office until you approve it."
            </p>
            <h3>"How to play"</h3>
            <ul class="howto">
                <li>"Read Pip's work and compare it with the record beside it."</li>
                <li>"Mark anything wrong with the red pen: click it, or press Enter or Space."</li>
                <li>{move || if game.with(|g| g.settings.shortcuts) {
                    "Then stamp it: Approve (key A) or Send back (key S). These single-key shortcuts can be turned off in Settings."
                } else {
                    "Then choose Approve or Send back."
                }}</li>
                <li>"Return drafts that need corrections. Approving one costs all points on that draft, even after marking a problem. Approve drafts that match the source."</li>
                <li>"There are no timers. Take as long as you like."</li>
                <li>"New to this? Play with a guide: it explains every step, the best choice and why. You can turn it off in Settings."</li>
            </ul>
            <details><summary>"How review points work"</summary>
                <p>"A catch earns 10 points, or 5 after Frond’s hint. Each distinct mark on sound material costs 2. Returning a clean draft, skipping a draft or scene, or making an unsupported first scene choice costs 5 each. Skipped drafts earn no catch points. A day’s score stops at zero. You can always read the reference and use the navigation guide."</p>
            </details>
            <div class="actions">
                {resume_btn}
                <button id="nw-guide" type="button" class=if resuming { "stamp ghost" } else { "stamp approve" } on:click=move |_| start(true)>
                    {if resuming { "New week with a guide" } else { "Play with a guide" }}
                </button>
                <button id="nw-own" type="button" class="stamp ghost" on:click=move |_| start(false)>
                    {if resuming { "New week on my own" } else { "Play on my own" }}
                </button>
            </div>
            <div id="new-week-confirm" class="confirm" role="group" aria-labelledby="new-week-confirm-text" tabindex="-1" hidden=move || pending.get().is_none()>
                <p id="new-week-confirm-text">"Start a new week? This erases your current progress."</p>
                <button type="button" class="stamp send-back" on:click=move |_| { if let Some(g) = pending.get_untracked() { new_week(g) } }>
                    "Yes, start a new week"
                </button>
                <button
                    type="button"
                    class="stamp ghost"
                    on:click=move |_| {
                        let back = if pending.get_untracked() == Some(true) { "nw-guide" } else { "nw-own" };
                        pending.set(None);
                        ctx.say("Cancelled. Your progress is kept.");
                        request_animation_frame(move || focus_by_id(back));
                    }
                >
                    "Cancel"
                </button>
            </div>
        </section>
    }
}

fn morning_screen(ctx: Ctx) -> impl IntoView {
    let d = ctx.game.with_untracked(|g| g.day);
    let day = &DAYS[d];
    view! {
        <section class="panel morning" aria-labelledby="screen-title">
            {heading(format!("{}: {}", day.name, day.title))}
            <article class="mail">
                <div class="mail-head">
                    <Marisol size=64 />
                    <dl class="mail-meta">
                        <dt>"From"</dt>
                        <dd>"Marisol, Executive Director"</dd>
                        <dt>"Subject"</dt>
                        <dd>{day.email.subject.as_str()}</dd>
                    </dl>
                </div>
                <div class="mail-body">{day.email.body.iter().map(|p| view! { <p>{p.as_str()}</p> }).collect_view()}
                    {(d == 4).then(|| view! { <p><strong>"From stewardship, re Wednesday: "</strong>{ctx.game.with_untracked(|g| g.stewardship_note())}</p> })}
                </div>
            </article>
            <div class="actions">
                <button type="button" class="stamp approve" on:click=move |_| ctx.act(|g| g.start_day())>
                    "Start work"
                </button>
            </div>
        </section>
    }
}

fn signature_screen(ctx: Ctx) -> impl IntoView {
    let game = ctx.game;
    let d = game.with_untracked(|g| g.day);
    let sig = DAYS[d].signature.as_ref().expect("signature stage needs a signature");
    let options = game.with_untracked(|g| g.scene_choices(d));
    let chosen = move || game.with(|g| g.sig_choice);
    let good = move || chosen().is_some_and(|c| options[c].good);
    let choose = move |i: usize| ctx.act(move |g| g.choose(i));
    let reduce = move || game.with(|g| g.settings.reduced_motion);

    let choices = match sig.kind.as_str() {
        "counter" => {
            let c = &sig.choices[0];
            let from = sig.from.unwrap_or(0.0);
            let to = c.value.unwrap_or(0.0);
            view! {
                <div class="counter-box">
                    <p class="counter-label">"Q21 word count"</p>
                    <p class="counter" class=("rolled", move || chosen().is_some()) aria-hidden="true">
                        {move || if chosen().is_some() { format!("{to}") } else { format!("~{from}") }}
                    </p>
                    <p class="sr-only">
                        {move || if chosen().is_some() { format!("Real count: {to} words.") } else { format!("Pip's guess: about {from} words.") }}
                    </p>
                    <button type="button" class="stamp send-back" on:click=move |_| choose(0) disabled=move || chosen().is_some()>
                        {c.label.as_str()}
                    </button>
                </div>
            }
            .into_any()
        }
        "bars" => {
            let max = sig.choices.iter().filter_map(|c| c.value).fold(1.0, f64::max);
            view! {
                <div class="chart" role="group" aria-label="Board chart: award totals by program, in millions of dollars">
                    {options
                        .iter()
                        .enumerate()
                        .map(|(i, c)| {
                            let v = c.value.unwrap_or(0.0);
                            view! {
                                <button
                                    type="button"
                                    class="bar-btn"
                                    aria-pressed=move || (chosen() == Some(i)).to_string()
                                    on:click=move |_| choose(i)
                                >
                                    <span class="bar-fill" style:height=format!("{}%", v / max * 100.0)></span>
                                    <span class="bar-text">{format!("{}: ${v}M", c.label)}</span>
                                </button>
                            }
                        })
                        .collect_view()}
                </div>
            }
            .into_any()
        }
        "switch" => {
            let c = &sig.choices[0];
            view! {
                <div class="switch-box">
                    <button
                        type="button"
                        role="switch"
                        class="big-switch"
                        class=("off", move || chosen().is_some())
                        aria-checked=move || (chosen().is_none()).to_string()
                        aria-label="Send automatically"
                        on:click=move |_| {
                            if chosen().is_none() {
                                choose(0)
                            }
                        }
                    >
                        <span class="knob" aria-hidden="true"></span>
                        <span class="switch-text">
                            {move || if chosen().is_some() { c.label.as_str() } else { "SEND AUTOMATICALLY" }}
                        </span>
                    </button>
                </div>
            }
            .into_any()
        }
        kind => {
            let plugs = kind == "plugs";
            view! {
                <div class=if plugs { "plugs" } else { "choices" }>
                    {options
                        .iter()
                        .enumerate()
                        .map(|(i, c)| {
                            view! {
                                <button
                                    type="button"
                                    class=if plugs { "plug" } else { "choice" }
                                    class=("pulled", move || chosen() == Some(i))
                                    aria-pressed=move || (chosen() == Some(i)).to_string()
                                    disabled=move || plugs && good()
                                    on:click=move |_| choose(i)
                                >
                                    {if plugs { format!("Pull the {} plug", c.label.to_lowercase()) } else { c.label.clone() }}
                                </button>
                            }
                        })
                        .collect_view()}
                </div>
            }
            .into_any()
        }
    };

    view! {
        <section class="panel signature" aria-labelledby="screen-title">
            {heading(sig.title.clone())}
            <div class="scene">{lines_view(&sig.lines)}</div>
            {(d == 4).then(|| view! { <p><strong>"Wednesday’s handoff. "</strong>{game.with_untracked(|g| g.stewardship_note())}</p> })}
            <p class="prompt">{sig.prompt.as_str()}</p>
            {choices}
            <p class="response" class=("instant", reduce)>
                {move || chosen().map(|c| options[c].response.clone())}
            </p>
            {move || good().then(|| view! { <div class="scene">{lines_view(&sig.after)}</div> })}
            <div class="actions">
                <button type="button" class="stamp approve" disabled=move || !good() on:click=move |_| ctx.act(|g| g.sig_continue())>
                    "Continue"
                </button>
                <button type="button" class="link-btn" on:click=move |_| ctx.act(|g| g.skip_scene())>
                    "Skip this scene (−5)"
                </button>
            </div>
        </section>
    }
}

fn kind_label(kind: &str) -> &'static str {
    match kind {
        "email" => "Email",
        "table" => "Spreadsheet",
        "chart" => "Chart",
        _ => "Document",
    }
}

/// A markable part of an item: a button that toggles its flag with a click, Enter or Space.
fn mark_btn(ctx: Ctx, i: usize, class: &'static str, name: Option<String>, body: impl IntoView + 'static) -> impl IntoView {
    let game = ctx.game;
    let flagged = move || game.with(|g| g.cur().flags.get(i).copied().unwrap_or(false));
    view! {
        <span
            role="button"
            tabindex="0"
            class=class
            class=("marked", flagged)
            aria-label=name
            aria-pressed=move || flagged().to_string()
            on:click=move |_| ctx.act(move |g| g.flag(i))
            on:keydown=move |e| {
                let k = e.key();
                if k == "Enter" || k == " " {
                    e.prevent_default();
                    if !e.repeat() {
                        ctx.act(move |g| g.flag(i));
                    }
                }
            }
        >
            {body}
        </span>
    }
}

fn item_screen(ctx: Ctx, guided: bool) -> impl IntoView {
    let game = ctx.game;
    let (d, pos, item, order) = game.with_untracked(|g| (g.day, g.pos, g.item(), g.part_order[g.day][g.item_index()].clone()));
    let day = &DAYS[d];
    let n_paras: usize = item.paras.iter().map(|p| p.len()).sum();
    let n_rows: usize = item.rows.iter().map(|r| r.len()).sum();

    let seg = move |i: usize, p: &'static Part, class: &'static str| mark_btn(ctx, i, class, None, p.text.as_str());

    let paras = {
        let mut off = 0;
        item.paras
            .iter()
            .map(|para| {
                let start = off;
                off += para.len();
                view! {
                    <p>
                        {para
                            .iter()
                            .enumerate()
                            .map(|(k, p)| view! { {seg(start + k, p, "seg")} " " })
                            .collect_view()}
                    </p>
                }
            })
            .collect_view()
    };

    let table = (!item.rows.is_empty()).then(|| {
        let starts: Vec<usize> = item.rows.iter().scan(n_paras, |off, r| { *off += r.len(); Some(*off - r.len()) }).collect();
        view! {
            <div class="table-wrap">
                <table class="sheet">
                    <caption class="sr-only">{item.title.as_str()}</caption>
                    <thead>
                        <tr>{item.head.iter().map(|h| view! { <th scope="col">{h.as_str()}</th> }).collect_view()}</tr>
                    </thead>
                    <tbody>
                        {order
                            .iter()
                            .map(|&r| {
                                let start = starts[r];
                                view! {
                                    <tr>
                                        {item.rows[r]
                                            .iter()
                                            .enumerate()
                                            .map(|(k, p)| {
                                                let name = (k != 0).then(|| {
                                                    let column = item.head.get(k).map(String::as_str).unwrap_or("Value");
                                                    format!("{}, {column} for {}", p.text, item.rows[r][0].text)
                                                });
                                                let button = mark_btn(ctx, start + k, "seg cell", name, p.text.as_str());
                                                if k == 0 {
                                                    view! { <th scope="row">{button}</th> }.into_any()
                                                } else {
                                                    view! { <td>{button}</td> }.into_any()
                                                }
                                            })
                                            .collect_view()}
                                    </tr>
                                }
                            })
                            .collect_view()}
                    </tbody>
                </table>
            </div>
        }
    });

    let chart = (!item.bars.is_empty()).then(|| {
        let start = n_paras + n_rows;
        let max = item.bars.iter().filter_map(|b| b.value).fold(1.0, f64::max);
        view! {
            <p class="chart-unit">{item.unit.as_str()}</p>
            <div class="chart" role="group" aria-label=format!("Bar chart: {}", item.title)>
                {order
                    .iter()
                    .map(|&k| {
                        let (i, b) = (start + k, &item.bars[k]);
                        let h = b.value.unwrap_or(0.0) / max * 100.0;
                        mark_btn(
                            ctx,
                            i,
                            "bar-btn",
                            None,
                            view! {
                                <span class="bar-fill" style=format!("--amount: {h}%")></span>
                                <span class="bar-text">{b.text.as_str()}</span>
                            },
                        )
                    })
                    .collect_view()}
            </div>
        }
    });

    let sum_result = RwSignal::new(None::<String>);
    let sum_check = item.sum_check.as_ref().map(|label| {
        let rows = &item.rows;
        let digits = |s: &str| s.chars().filter(|c| c.is_ascii_digit()).collect::<String>().parse::<u64>().unwrap_or(0);
        let sum: u64 = rows[..rows.len() - 1].iter().map(|r| digits(&r[1].text)).sum();
        let claimed = &rows[rows.len() - 1][1].text;
        let s = sum.to_string();
        let mut grouped = String::new();
        for (k, ch) in s.chars().enumerate() {
            if k > 0 && (s.len() - k) % 3 == 0 {
                grouped.push(',');
            }
            grouped.push(ch);
        }
        let msg = format!("The lines add up to ${grouped}. The total row says {claimed}.");
        view! {
            <div class="sum-check">
                <button
                    type="button"
                    class="link-btn"
                    on:click=move |_| {
                        sum_result.set(Some(msg.clone()));
                        ctx.say(msg.clone());
                    }
                >
                    {label.as_str()}
                </button>
                <p class="sum-result">{move || sum_result.get()}</p>
            </div>
        }
    });

    // The record shows twice: inline above the stamps on narrow screens, and in the side
    // column on wide ones. CSS hides one of them, so a screen reader meets it once.
    let ref_card = move |class: &'static str, id: &'static str| (!item.reference.is_empty()).then(|| {
        view! {
            <section class=class aria-labelledby=id>
                <h3 id=id>{if item.reference_title.is_empty() { "Record" } else { item.reference_title.as_str() }}</h3>
                <dl>
                    {item
                        .reference
                        .iter()
                        .map(|(k, v)| view! { <dt>{k.as_str()}</dt> <dd>{v.as_str()}</dd> })
                        .collect_view()}
                </dl>
                {item.reference_links.iter().map(|(label,url)| view! { <p><a href=url.as_str()>{label.as_str()}</a></p> }).collect_view()}
            </section>
        }
    });
    let reference = ref_card("card reference reference-side", "ref-title");
    let reference_inline = ref_card("card reference reference-inline", "ref-title-inline");

    let pip_worried = move || game.with(|g| g.item().traps.iter().any(|t| t.sorry == g.pip));
    let hint = move || {
        game.with(|g| {
            if g.cur().hint {
                view! { <p class="hint"><strong>"Frond's hint: "</strong>{item.hint.as_str()}</p> }.into_any()
            } else if g.settings.confident {
                view! { <p class="small">"Confident Pip mode: Frond keeps quiet."</p> }.into_any()
            } else {
                view! {
                    <p class="small">
                        "Frond grows a leaf for every problem you catch, and gives a hint after 2 marks on things that are fine."
                    </p>
                }
                .into_any()
            }
        })
    };

    let marks = move || {
        game.with(|g| {
            let n = g.cur().flags.iter().filter(|f| **f).count();
            match n {
                0 => "No red pen marks yet.".to_string(),
                1 => "1 red pen mark.".to_string(),
                n => format!("{n} red pen marks."),
            }
        })
    };

    view! {
        <div class="desk">
            <article class=format!("paper kind-{}", item.kind) aria-labelledby="screen-title">
                {heading(item.title.clone())}
                <ul class="meta-list">
                    <li>{format!("{}, item {} of {}", kind_label(&item.kind), pos + 1, day.items.len())}</li>
                    {(!item.meta.is_empty()).then(|| item.meta.split(" \u{b7} ").map(|m| view! { <li>{m}</li> }).collect_view())}
                </ul>
                <p class="instructions">"Compare the draft with the record. Mark errors, then Send back for correction. Approve only a draft that can stand as written."</p>
                <div class="work">
                    {chart}
                    {table}
                    <div class="text">{paras}</div>
                    {sum_check}
                </div>
                {reference_inline}
                <div class="stamps" role="group" aria-label="Stamp the draft">
                    <button type="button" class="stamp approve" aria-keyshortcuts=move || game.with(|g| g.settings.shortcuts.then_some("A")) on:click=move |_| ctx.act(|g| g.approve())>
                        "Approve" {move || game.with(|g| g.settings.shortcuts).then(|| view! { " " <kbd>"A"</kbd> })}
                    </button>
                    <button type="button" class="stamp send-back" aria-keyshortcuts=move || game.with(|g| g.settings.shortcuts.then_some("S")) on:click=move |_| ctx.act(|g| g.send_back())>
                        "Send back" {move || game.with(|g| g.settings.shortcuts).then(|| view! { " " <kbd>"S"</kbd> })}
                    </button>
                </div>
                <p class="small">{marks}</p>
                <button type="button" class="link-btn" on:click=move |_| ctx.act(|g| g.skip_item())>
                    "Skip this item (no catch points, −5)"
                </button>
            </article>
            <aside class="side" aria-label="Guide, Pip, the record and Frond">
                {guided.then(|| guide_panel(ctx))}
                <section class="card pip-card" aria-labelledby="pip-title">
                    <h3 id="pip-title">"Pip says"</h3>
                    <div class="pip-row">
                        {move || view! { <Pip size=64 worried=pip_worried() /> }}
                        <p class="bubble">{move || game.with(|g| g.pip.clone())}</p>
                    </div>
                </section>
                {reference}
                <section class="card frond-card" aria-labelledby="frond-title">
                    <h3 id="frond-title">"Frond"</h3>
                    {frond(ctx)}
                    {hint}
                </section>
            </aside>
        </div>
    }
}

fn comic_screen(ctx: Ctx) -> impl IntoView {
    let (d, item, t) = ctx.game.with_untracked(|g| (g.day, g.item(), g.comic_trap));
    let trap = &item.traps[t];
    let [_, _, third] = comic_panels(d, &trap.comic);
    let third = match third {
        Panel::Walt => view! { <Walt size=90 /> }.into_any(),
        Panel::Frond => view! { <Frond caught=Signal::stored(3) missed=Signal::stored(0) gold=Signal::stored(false) /> }.into_any(),
        Panel::Prop(d) => view! { <ComicProp day=d /> }.into_any(),
        _ => view! { <Marisol size=90 worried=true /> }.into_any(),
    };
    view! {
        <section class="panel comic-screen" aria-labelledby="screen-title">
            {heading(format!("What went wrong: {}", trap.name))}
            <p class="lede">"You approved it. Here's what happens next."</p>
            <div class=format!("comic day-{d}")>
                <figure class="panel-1">
                    <Pip size=90 />
                    <figcaption>{trap.comic[0].as_str()}</figcaption>
                </figure>
                <figure class="panel-2">
                    <ComicProp day=d />
                    <figcaption>{trap.comic[1].as_str()}</figcaption>
                </figure>
                <figure class="panel-3">
                    {third}
                    <figcaption>{trap.comic[2].as_str()}</figcaption>
                </figure>
            </div>
            <p class="fix">
                <strong>"What should happen instead: "</strong>
                {trap.fix.as_str()}
            </p>
            <p class="small">
                "Rewind to fix the draft. Problems you approved now score 0, and Frond droops a little. Frond never dies."
            </p>
            <div class="actions">
                <button type="button" class="stamp approve" on:click=move |_| ctx.act(|g| g.rewind())>
                    "Rewind"
                </button>
            </div>
        </section>
    }
}

fn trap_outcome(points: u32, found: bool, missed: bool) -> (&'static str, &'static str) {
    match (found, missed, points) {
        (true, false, p) if p == POINTS => ("hit", "Caught, +10"),
        (true, false, p) if p == HINT_POINTS => ("hit", "Caught after a hint, +5"),
        (true, true, _) => ("miss", "Unsafe approval, +0"),
        _ => ("miss", "Missed, +0"),
    }
}

fn badge_view(name: &str, earned: bool) -> impl IntoView {
    let label = if earned { format!("{name} badge earned") } else { format!("{name} badge, not earned this time") };
    view! {
        <div class="badge" class=("earned", earned)>
            <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                <circle cx="20" cy="20" r="17" fill=if earned { "#e3b23c" } else { "#e6e1d4" } stroke="#23332A" stroke-width="2" />
                <path d="M20 30 C19 24 21 16 19 9 M20 24 L14 20 M20 20 L26 16 M20 16 L15 13" stroke="#23332A" stroke-width="1.8" fill="none" />
            </svg>
            <span>{label}</span>
        </div>
    }
}

fn role_replay() -> impl IntoView {
    let reviewer = RwSignal::new(false);
    let answer = RwSignal::new(None::<usize>);
    let switch_role = move |is_reviewer| { reviewer.set(is_reviewer); answer.set(None); };
    let feedback = move || match (reviewer.get(), answer.get()?) {
        (false, 0) => Some("Check what the tool did. Generating substantive text triggers disclosure even when you edit the result."),
        (false, 1) => Some("Yes. An applicant using generated prose must describe where and how they used it, verify the text and take responsibility for it. Ordinary assistive spelling and punctuation checks have a different rule."),
        (false, _) => Some("Writing it yourself is available. In this case the applicant chose to use generated prose, so that use must be disclosed."),
        (true, 2) => Some("Yes. Section 9 reserves proposal assessment and applicant feedback for human reviewers. The applicant’s disclosure option does not grant the reviewer permission."),
        (true, _) => Some("Section 9 prohibits using generative AI to assess proposals or construct reviewer feedback. Disclosure cannot authorize that use."),
    };
    view! {
        <section class="card" aria-labelledby="role-replay-title">
            <h3 id="role-replay-title">"Try the same paragraph in another role"</h3>
            <p>"The sample proposal says, “Residents will choose the interview questions.” Apply the real Spencer Foundation policy to this fictional paragraph."</p>
            <div class="actions" role="group" aria-label="Role in this example">
                <button type="button" aria-pressed=move || (!reviewer.get()).to_string() on:click=move |_| switch_role(false)>"Applicant"</button>
                <button type="button" aria-pressed=move || reviewer.get().to_string() on:click=move |_| switch_role(true)>"Reviewer"</button>
            </div>
            <p>{move || if reviewer.get() { "You are assessing this paragraph. What can you do with Pip’s offer to write your feedback?" } else { "You choose to include prose Pip generated for this paragraph. What must you do before submitting?" }}</p>
            <div class="choices" role="group" aria-label="Choose a response">
                {["Use the generated prose silently.", "Verify the generated prose and disclose how it was used.", "Write the assessment yourself, without generative AI."].into_iter().enumerate().map(|(i, label)| view! {
                    <button type="button" class="choice" aria-pressed=move || (answer.get() == Some(i)).to_string() on:click=move |_| answer.set(Some(i))>{label}</button>
                }).collect_view()}
            </div>
            <p role="status">{feedback}</p>
            <a href="https://www.spencer.org/resources/policy-on-the-use-of-generative-ai-at-the-spencer-foundation">"Spencer’s policy, sections 6, 7 and 9"</a>
        </section>
    }
}

fn review_screen(ctx: Ctx) -> impl IntoView {
    let g = ctx.game.get_untracked();
    let d = g.day;
    let day = &DAYS[d];
    let s = g.day_stats(d);
    let earned = g.badge_earned(d);
    let record = &g.scenes[d];
    let options = g.scene_choices(d);
    let first = record.first.map(|i| options[i].label.as_str()).unwrap_or("No recorded choice");
    let submitted = record.submitted.map(|i| options[i].label.as_str()).unwrap_or(if record.skipped { "Skipped" } else { "No recorded submission" });
    let rows = g.order[d]
        .iter()
        .flat_map(|&i| {
            let item = &day.items[i];
            let st = g.items[d][i].clone();
            item.traps
                .iter()
                .zip(st.traps)
                .map(|(t, ts)| {
                    let (class, label) = if st.skipped { ("miss", "Skipped draft, +0") } else { trap_outcome(ts.points, ts.found, ts.missed) };
                    view! {
                        <li class=class>
                            <strong>{label} ": " {t.name.as_str()}</strong>
                            <span class="fix-line">{t.fix.as_str()}</span>
                        </li>
                    }
                })
                .collect::<Vec<_>>()
        })
        .collect_view();
    let next_label = if d + 1 < DAYS.len() {
        format!("Next: {} morning", DAYS[d + 1].name)
    } else {
        "Friday, 5 pm: Marisol wants a word".to_string()
    };
    let prompt = day.prompt.clone();
    view! {
        <section class="panel review" aria-labelledby="screen-title">
            {heading(format!("{} review", day.name))}
            {g.legacy_progress.then(|| view! { <p>"This week began in an earlier edition. Its completed work carries forward. Older scenes have no recorded submission. A fresh week uses the current cases throughout."</p> })}
            {g.guided_day(d).then(|| view! { <p class="guided-tag">"Played with the guide"</p> })}
            {g.answer_days[d].then(|| view! { <p>"Opened a worked answer today."</p> })}
            <p class="big">
                {format!("You caught {} of {} problems before approving. Points today: {}.", s.caught, s.total, s.points)}
            </p>
            <ul class="trap-list">{rows}</ul>
            <p>{format!("Unsupported marks: {}. Clean drafts returned: {}. Unsafe approvals: {}. Skipped drafts: {}.", s.false_marks, s.clean_holds, s.unsafe_approvals, s.skipped)}</p>
            <p><strong>"Scene · first choice. "</strong>{first}<br/><strong>"Submitted action. "</strong>{submitted}</p>
            {badge_view(&day.badge, earned)}
            {(!earned).then(|| view! { <p class="small">"A badge requires every problem caught, clean records left clear, and a supported first scene choice submitted. Skipping or approving an uncorrected draft leaves the badge open for a replay."</p> })}
            {(d == 0).then(role_replay)}
            <section class="card real" aria-labelledby="real-title">
                <h3 id="real-title">"Do it for real"</h3>
                <p>"Try this with the fictional kit or approved sample records in a tool your organization has cleared for those records. Check the result against the source before acting."</p>
                <blockquote class="prompt-text">{day.prompt.as_str()}</blockquote>
                <button
                    type="button"
                    class="link-btn"
                    on:click=move |_| {
                        copy_text(ctx, &prompt, "Prompt copied to your clipboard.");
                    }
                >
                    "Copy prompt"
                </button>
            </section>
            <div class="actions">
                <button
                    type="button"
                    class="stamp approve"
                    on:click=move |_| {
                        ctx.act(|g| {
                            g.review_next();
                            if g.stage == Stage::Morning {
                                format!("{} morning. An email from Marisol.", DAYS[g.day].name)
                            } else {
                                "Friday, 5 pm, in Marisol's office.".into()
                            }
                        })
                    }
                >
                    {next_label}
                </button>
            </div>
        </section>
    }
}

fn review_letter(g: &Game) -> Vec<String> {
    let total = total_traps();
    let caught = g.caught();
    let opening = if g.gold_pot() && g.score() * 10 >= total as u32 * POINTS * 9 {
        "This was an exceptional first week. Almost nothing got past you, and Pip has started asking \"what would the coordinator check?\" before saying \"Done!\"."
    } else if g.gold_pot() {
        "This was a strong first week. You caught most of what mattered, and when something slipped through, you rewound and fixed it."
    } else if caught * 3 >= total {
        "This was a real first week: some good catches and some things that got out the door. That's how everyone learns this job, me included."
    } else {
        "Pip moved fast this week. Pick a decision to rehearse again with the source record open."
    };
    let mut out = vec![
        opening.to_string(),
        format!("You caught {caught} of {total} problems before approval, for {} of {} points.", g.score(), total as u32 * POINTS),
    ];
    for (d, day) in DAYS.iter().enumerate() {
        let s = g.day_stats(d);
        out.push(format!(
            "{} ({}): {} of {} caught. Unsupported marks: {}. Clean drafts returned: {}. Unsafe approvals: {}. Skipped drafts: {}{}{}{}.",
            day.name,
            day.title,
            s.caught,
            s.total,
            s.false_marks, s.clean_holds, s.unsafe_approvals, s.skipped,
            if s.scene_skipped { ", scene skipped" } else if s.first_scene_miss { ", scene choice revised" } else { "" },
            if g.badge_earned(d) { ", badge earned" } else { "" },
            if g.guided_day(d) { ", played with the guide" } else { "" }
        ));
    }
    let missed: Vec<String> = DAYS
        .iter()
        .enumerate()
        .flat_map(|(d, day)| {
            day.items.iter().enumerate().flat_map(move |(i, item)| {
                item.traps.iter().enumerate().filter_map(move |(t, trap)| {
                    let ts = &g.items[d][i].traps[t];
                    (ts.missed || !ts.found).then(|| format!("{}: {}", trap.name, trap.fix))
                })
            })
        })
        .collect();
    if missed.is_empty() {
        out.push("For practice, give a colleague one source record and ask them to reproduce the decision from your handoff.".into());
    } else {
        out.push(format!("To practise ({} item{}):", missed.len(), if missed.len() == 1 { "" } else { "s" }));
        out.extend(missed);
    }
    out.push("Pip has asked to keep working with you. I said yes. Marisol 🌿".into());
    out
}

fn finale_screen(ctx: Ctx) -> impl IntoView {
    let g = ctx.game.get_untracked();
    let fri = &DAYS[DAYS.len() - 1];
    let letter = review_letter(&g);
    view! {
        <section class="panel finale" aria-labelledby="screen-title">
            {heading("One more thing".into())}
            <p class="lede">"Friday, 5 pm, in Marisol's office."</p>
            <div class="scene">{lines_view(&fri.finale)}</div>
            <section class="card letter" aria-labelledby="letter-title">
                <h3 id="letter-title">"Your performance review"</h3>
                {letter.into_iter().map(|p| view! { <p>{p}</p> }).collect_view()}
            </section>
            <div class="actions">
                <button
                    type="button"
                    class="stamp approve"
                    on:click=move |_| {
                        ctx.act(|g| {
                            g.stage = Stage::Card;
                            "Your Fernway practice record.".into()
                        })
                    }
                >
                    "See your Fernway practice record"
                </button>
            </div>
        </section>
    }
}

fn fern_size(g: &Game) -> &'static str {
    let (c, t) = (g.caught(), total_traps());
    if g.gold_pot() {
        "A full fern in a gold pot"
    } else if c * 3 >= t {
        "A healthy young fern"
    } else {
        "A brave little sprout"
    }
}

fn pip_quote(g: &Game) -> &'static str {
    let q = &EXTRAS.quotes;
    q[(g.score() as usize / 10 + g.missed()) % q.len()].as_str()
}

fn card_text(g: &Game) -> String {
    let badges: Vec<&str> = (0..DAYS.len()).filter(|&d| g.badge_earned(d)).map(|d| DAYS[d].badge.as_str()).collect();
    format!(
        "A week at Fernway: practice record\nScore: {} of {}\nProblems caught: {} of {}\n{}\nFrond: {}\nBadges: {}\nDays with the guide: {} · Worked answers opened on {} days\nPip says: \"{}\"",
        g.score(),
        total_traps() as u32 * POINTS,
        g.caught(),
        total_traps(),
        practice_status(g),
        fern_size(g),
        if badges.is_empty() { "none yet".to_string() } else { badges.join(", ") },
        (0..DAYS.len()).filter(|&d| g.guided_day(d)).count(),
        g.answer_days.iter().filter(|v| **v).count(),
        pip_quote(g)
    )
}

fn practice_status(g: &Game) -> &'static str {
    if g.legacy_progress {
        "Includes earlier-edition practice."
    } else if g.items.iter().flatten().any(|s| s.unsafe_approval) {
        "Unsafe approval recorded. Rehearse the release decision."
    } else if g.scenes.iter().any(|s| s.skipped) || g.items.iter().flatten().any(|s| s.skipped) {
        "Partial practice. Some decisions were skipped."
    } else {
        "Practice record for this fictional week."
    }
}

/// Characters that fit the card's text column at 30px Georgia (about 800px).
const CARD_COLS: usize = 46;

/// Greedy word wrap, so long card lines are split instead of clipped by the canvas edge.
fn wrap(line: &str, cols: usize) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for w in line.split(' ') {
        match out.last_mut() {
            Some(l) if l.chars().count() + 1 + w.chars().count() <= cols => {
                l.push(' ');
                l.push_str(w);
            }
            _ => out.push(w.to_string()),
        }
    }
    out
}

fn download_card(g: &Game) -> Result<(), wasm_bindgen::JsValue> {
    use web_sys::{CanvasRenderingContext2d, HtmlCanvasElement, HtmlElement};
    let doc = document();
    let canvas: HtmlCanvasElement = doc.create_element("canvas")?.dyn_into()?;
    canvas.set_width(1200);
    canvas.set_height(675);
    let cx: CanvasRenderingContext2d = canvas.get_context("2d")?.ok_or("no 2d context")?.dyn_into()?;
    cx.set_fill_style_str("#f7f1e3");
    cx.fill_rect(0.0, 0.0, 1200.0, 675.0);
    cx.set_fill_style_str("#ffffff");
    cx.fill_rect(40.0, 40.0, 1120.0, 595.0);
    cx.set_stroke_style_str("#23332A");
    cx.set_line_width(4.0);
    cx.stroke_rect(40.0, 40.0, 1120.0, 595.0);
    // Frond: pot, stem and one leaf per catch.
    cx.set_fill_style_str(if g.gold_pot() { "#e3b23c" } else { "#b86b45" });
    cx.fill_rect(150.0, 470.0, 140.0, 120.0);
    cx.stroke_rect(150.0, 470.0, 140.0, 120.0);
    let leaves = g.caught().min(36);
    cx.set_stroke_style_str("#2d5a3d");
    cx.begin_path();
    cx.move_to(220.0, 470.0);
    cx.line_to(220.0, 450.0 - 11.0 * (leaves / 2) as f64);
    cx.stroke();
    cx.set_fill_style_str("#3f7a52");
    for k in 0..leaves {
        let side = if k % 2 == 0 { -1.0 } else { 1.0 };
        let y = 455.0 - (k / 2) as f64 * 11.0;
        cx.begin_path();
        cx.ellipse(220.0 + side * 26.0, y, 28.0, 7.0, side * 0.45, 0.0, std::f64::consts::TAU)?;
        cx.fill();
    }
    cx.set_fill_style_str("#2d5a3d");
    cx.set_font("bold 60px Georgia, serif");
    cx.fill_text("Fernway practice record", 360.0, 150.0)?;
    cx.set_fill_style_str("#23332A");
    cx.set_font("30px Georgia, serif");
    let rows = card_text(g).lines().skip(1).flat_map(|l| wrap(l, CARD_COLS)).collect::<Vec<_>>();
    for (k, line) in rows.iter().enumerate() {
        cx.fill_text(line, 360.0, 212.0 + k as f64 * ((590.0_f64 - 212.0) / (rows.len() - 1).max(1) as f64).min(42.0))?;
    }
    let url = canvas.to_data_url()?;
    let a: HtmlElement = doc.create_element("a")?.dyn_into()?;
    a.set_attribute("href", &url)?;
    a.set_attribute("download", "fernway-practice-record.png")?;
    doc.body().ok_or("no body")?.append_child(&a)?;
    a.click();
    a.remove();
    Ok(())
}

fn card_screen(ctx: Ctx) -> impl IntoView {
    let game = ctx.game;
    let g = game.get_untracked();
    let badges = (0..DAYS.len()).map(|d| badge_view(&DAYS[d].badge, g.badge_earned(d))).collect_view();
    let text = card_text(&g);
    let text_copy = text.clone();
    view! {
        <section class="panel card-screen" aria-labelledby="screen-title">
            {heading("Your Fernway practice record".into())}
            <div class="eow" role="group" aria-label="Fernway practice record">
                <div class="eow-fern">{frond(ctx)}</div>
                <div class="eow-body">
                    <p class="eow-role">{practice_status(&g)}</p>
                    <p class="big">{format!("{} of {} points", g.score(), total_traps() as u32 * POINTS)}</p>
                    <p>{format!("Problems caught: {} of {}", g.caught(), total_traps())}</p>
                    <p>{format!("Frond: {}", fern_size(&g))}</p>
                    <div class="badges">{badges}</div>
                    <blockquote class="quote">
                        <Pip size=48 />
                        <p>"Pip says: \u{201c}" {pip_quote(&g)} "\u{201d}"</p>
                    </blockquote>
                </div>
            </div>
            <div class="actions">
                <button
                    type="button"
                    class="stamp approve"
                    on:click=move |_| {
                        let ok = game.with_untracked(download_card).is_ok();
                        ctx.say(if ok { "Card image downloaded." } else { "Sorry, the card image couldn't be made in this browser. Try Copy text." });
                    }
                >
                    "Download card"
                </button>
                <button
                    type="button"
                    class="stamp ghost"
                    on:click=move |_| {
                        copy_text(ctx, &text_copy, "Card text copied to your clipboard.");
                    }
                >
                    "Copy text"
                </button>
                <button
                    type="button"
                    class="stamp ghost"
                    on:click=move |_| {
                        ctx.act(|g| {
                            restart(g, g.plays + 1, g.settings.clone(), Stage::Morning);
                            "A new week. The items come in a new order. Turn on Confident Pip in Settings for no hints.".into()
                        })
                    }
                >
                    "Play the week again"
                </button>
            </div>
            <p class="small">"The card has no personal data. Copy text gives:"</p>
            <pre class="card-text">{text}</pre>
        </section>
    }
}

// ---------- Guided mode ----------

/// One line the live region reads when a new screen opens in Guided mode.
fn guide_intro(g: &Game) -> Option<String> {
    if !g.settings.guided {
        return None;
    }
    let day = &DAYS[g.day];
    match g.stage {
        Stage::Morning => Some(day.guide_morning.clone()),
        Stage::Signature => day.signature.as_ref().and_then(|s| s.guide_steps.first().cloned()),
        Stage::Item => g.item().guide_steps.first().map(|step| {
            if g.settings.shortcuts { format!("{step} Press G for every step.") } else { step.clone() }
        }),
        Stage::Comic => Some("Press Rewind, then mark the problem and send the draft back.".into()),
        Stage::Review => Some("Read what you caught and missed, then copy the prompt to try it for real.".into()),
        _ => None,
    }
}

struct GuideText {
    steps: Vec<String>,
    best: String,
    why: String,
    /// Each trap on this item with its reason, shown with the answer.
    item: Option<&'static Item>,
}

fn guide_text(g: &Game) -> GuideText {
    let day = &DAYS[g.day];
    let plain = |steps: &[&str], why: &str| GuideText {
        steps: steps.iter().map(|s| s.to_string()).collect(),
        best: String::new(),
        why: why.to_string(),
        item: None,
    };
    match g.stage {
        Stage::Morning => GuideText {
            steps: vec![day.guide_morning.clone(), "Press Start work.".into()],
            best: String::new(),
            why: String::new(),
            item: None,
        },
        Stage::Signature => {
            let s = day.signature.as_ref().expect("signature stage has a signature");
            let (best, why) = g.incomplete_handoff(g.day).map_or((&s.best_choice, &s.why), |branch| (&branch.best_choice, &branch.why));
            GuideText { steps: s.guide_steps.clone(), best: best.clone(), why: why.clone(), item: None }
        }
        Stage::Item => {
            let item = g.item();
            GuideText { steps: item.guide_steps.clone(), best: item.best_choice.clone(), why: item.why.clone(), item: Some(item) }
        }
        Stage::Comic => {
            let trap = &g.item().traps[g.comic_trap];
            GuideText {
                steps: vec![
                    "Read the three panels: this is what approving would have caused.".into(),
                    "Press Rewind to go back to the draft.".into(),
                    format!("Mark the problem: {}.", trap.name),
                    "Then press Send back.".into(),
                ],
                best: format!("Mark it, then Send back. {}", trap.fix),
                why: trap.why.clone(),
                item: None,
            }
        }
        Stage::Review => plain(
            &[
                "Read each line: green was caught, red was missed.",
                "Read the fix under anything you missed.",
                "Copy the prompt to practise with fictional or approved sample records.",
                "Press Next when you are ready.",
            ],
            "Looking back at misses is how the habit sticks. The prompt turns today's check into a routine you can run at work.",
        ),
        Stage::Finale => plain(
            &[
                "Read Marisol's story about the gifts that went missing.",
                "Read your review, especially the To practise list.",
                "Press the button to see your card.",
            ],
            "The week's lesson: compare your sources before you act, whoever made the file. That includes Pip, Marisol and you.",
        ),
        Stage::Card | Stage::Title => plain(
            &[
                "Download or copy your card.",
                "To test yourself, play again on your own, or turn on Confident Pip in Settings for no hints.",
            ],
            "Replay to practise the checks in a different order. A new example is a better way to see what you can do without the answer.",
        ),
    }
}

/// The Guide: steps first, then the best choice and why on request.
fn guide_panel(ctx: Ctx) -> impl IntoView {
    let game = ctx.game;
    let (t, stage) = game.with_untracked(|g| (guide_text(g), g.stage));
    let revealed = RwSignal::new(false);
    let steps = t.steps.iter().map(|s| view! { <li>{s.clone()}</li> }).collect_view();
    let best = t.best.clone();
    let why = t.why.clone();
    let item = t.item;
    let answer = move || {
        let traps = item.filter(|i| !i.traps.is_empty()).map(|i| {
            view! {
                <h4>"Each problem, and why it matters"</h4>
                <ul class="guide-traps">
                    {i.traps
                        .iter()
                        .map(|tr| view! { <li><strong>{tr.name.as_str()} ". "</strong>{tr.why.as_str()}</li> })
                        .collect_view()}
                </ul>
            }
        });
        view! {
            <div id="guide-answer" class="guide-answer" tabindex="-1">
                <h4>"Best choice"</h4>
                <p>{best.clone()}</p>
                <h4>"Why"</h4>
                <p>{why.clone()}</p>
                {traps}
            </div>
        }
    };
    let reveal_msg = format!("Best choice: {} Why: {}", t.best, t.why);
    let has_answer = !t.best.is_empty();
    let why_only = (!has_answer && !t.why.is_empty()).then(|| {
        let w = t.why.clone();
        view! {
            <h4>"Why it matters"</h4>
            <p>{w}</p>
        }
    });
    view! {
        <section id="guide" class="guide" aria-labelledby="guide-title" tabindex="-1">
            <h3 id="guide-title">"Guide"</h3>
            <p class="small">"Read these steps or open the worked answer." {move || ctx.game.with(|g| g.settings.shortcuts).then_some(" Press G to jump here.")}</p>
            <h4>"What to do now"</h4>
            <ol class="guide-steps">{steps}</ol>
            {has_answer
                .then(|| {
                    view! {
                        {move || {
                            if revealed.get() {
                                answer().into_any()
                            } else {
                                let msg = reveal_msg.clone();
                                view! {
                                    <button
                                        type="button"
                                        class="stamp ghost"
                                        on:click=move |_| {
                                            revealed.set(true);
                                            ctx.game.update(|g| g.answer_days[g.day] = true);
                                            ctx.say(msg.clone());
                                            request_animation_frame(|| focus_by_id("guide-answer"));
                                        }
                                    >
                                        "Show best choice"
                                    </button>
                                }
                                    .into_any()
                            }
                        }}
                    }
                })}
            {why_only}
            {(stage == Stage::Item)
                .then(|| {
                    view! {
                        {move || {
                            let last = game.with(|g| g.guide_last.clone());
                            (!last.is_empty())
                                .then(|| {
                                    view! {
                                        <div class="guide-last">
                                            <h4>"Your last mark"</h4>
                                            <p>{last}</p>
                                        </div>
                                    }
                                })
                        }}
                    }
                })}
        </section>
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn card_wraps_the_badges_line_without_losing_a_badge() {
        let line = format!("Badges: {}", DAYS.iter().map(|d| d.badge.as_str()).collect::<Vec<_>>().join(", "));
        let rows = wrap(&line, CARD_COLS);
        assert!(rows.len() > 1, "five badges should need a second row");
        assert!(rows.iter().all(|r| r.chars().count() <= CARD_COLS), "{rows:?}");
        assert_eq!(rows.join(" "), line);
        assert!(wrap("short", CARD_COLS) == ["short"]);
    }
}
