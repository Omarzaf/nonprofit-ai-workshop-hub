//! Game content, loaded from `data/*.json` at compile time.
//! Edit the JSON files to change story text, traps and answers.

use serde::Deserialize;
use std::sync::{LazyLock, OnceLock};

#[derive(Deserialize, Debug)]
pub struct DayData {
    #[allow(dead_code)]
    pub id: String,
    pub name: String,
    pub title: String,
    pub badge: String,
    pub email: Email,
    pub items: Vec<Item>,
    #[serde(default)]
    pub signature: Option<Signature>,
    /// Tool-neutral prompt for the "Do it for real" panel.
    pub prompt: String,
    /// Friday only: Marisol's reveal before the review.
    #[serde(default)]
    pub finale: Vec<Line>,
    /// Guided mode: what the guide says on the morning email.
    #[serde(default)]
    pub guide_morning: String,
}

#[derive(Deserialize, Debug)]
pub struct Email {
    pub subject: String,
    pub body: Vec<String>,
}

#[derive(Deserialize, Debug, Clone)]
pub struct Line {
    pub who: String,
    pub text: String,
}

/// One piece of work Pip hands back.
#[derive(Deserialize, Debug)]
pub struct Item {
    #[allow(dead_code)]
    pub id: String,
    /// "email", "doc", "table" or "chart".
    pub kind: String,
    pub title: String,
    #[serde(default)]
    pub meta: String,
    /// What Pip says when handing the item over.
    pub pip: String,
    /// Frond's hint, shown after 2 wrong flags.
    pub hint: String,
    #[serde(default)]
    pub paras: Vec<Vec<Part>>,
    #[serde(default)]
    pub head: Vec<String>,
    #[serde(default)]
    pub rows: Vec<Vec<Part>>,
    #[serde(default)]
    pub bars: Vec<Part>,
    #[serde(default)]
    pub unit: String,
    #[serde(default)]
    pub reference_title: String,
    #[serde(default)]
    pub reference: Vec<(String, String)>,
    #[serde(default)]
    pub reference_links: Vec<(String, String)>,
    /// Table only: button label that adds column 2 of every row but the last.
    #[serde(default)]
    pub sum_check: Option<String>,
    /// Replays may reorder this table's rows or chart's bars (never the last row of a `sum_check` table).
    #[serde(default)]
    pub shuffle_parts: bool,
    pub traps: Vec<Trap>,
    /// Guided mode: short numbered steps, shown first.
    #[serde(default)]
    pub guide_steps: Vec<String>,
    /// Guided mode: which parts to mark and which stamp to press.
    #[serde(default)]
    pub best_choice: String,
    /// Guided mode: why that stamp is the right call.
    #[serde(default)]
    pub why: String,
}

/// A markable phrase, table cell or chart bar.
#[derive(Deserialize, Debug)]
pub struct Part {
    pub text: String,
    /// Id of the trap this part reveals, if any.
    #[serde(default)]
    pub trap: Option<String>,
    /// Pip's explanation when a fine part is flagged.
    #[serde(default)]
    pub note: Option<String>,
    /// Chart bars only: the bar height.
    #[serde(default)]
    pub value: Option<f64>,
}

#[derive(Deserialize, Debug)]
pub struct Trap {
    pub id: String,
    pub name: String,
    /// What should happen instead.
    pub fix: String,
    /// Pip's apology when the trap is flagged.
    pub sorry: String,
    /// Three captions for the consequence comic.
    pub comic: Vec<String>,
    /// Guided mode: why catching this matters for a small nonprofit.
    #[serde(default)]
    pub why: String,
}

#[derive(Deserialize, Debug)]
pub struct Signature {
    /// Item id this scene plays right before, wherever shuffling puts that item.
    /// Exactly one of `before_id` and `after_id` is set.
    #[serde(default)]
    pub before_id: Option<String>,
    /// Item id this scene plays right after.
    #[serde(default)]
    pub after_id: Option<String>,
    /// "plugs", "counter", "choice", "bars" or "switch".
    pub kind: String,
    pub title: String,
    pub lines: Vec<Line>,
    pub prompt: String,
    pub choices: Vec<Choice>,
    /// The Friday steward needs a different next action when Wednesday supplied no gift ID.
    #[serde(default)]
    pub incomplete_handoff: Option<Handoff>,
    /// Counter only: the number Pip claims before counting.
    #[serde(default)]
    pub from: Option<f64>,
    #[serde(default)]
    pub after: Vec<Line>,
    #[serde(default)]
    pub guide_steps: Vec<String>,
    #[serde(default)]
    pub best_choice: String,
    #[serde(default)]
    pub why: String,
}

#[derive(Deserialize, Debug)]
pub struct Handoff {
    pub choices: Vec<Choice>,
    pub best_choice: String,
    pub why: String,
}

#[derive(Deserialize, Debug)]
pub struct Choice {
    pub label: String,
    #[serde(default)]
    pub value: Option<f64>,
    pub response: String,
    pub good: bool,
}

#[derive(Deserialize, Debug)]
pub struct Term {
    pub term: String,
    pub meaning: String,
}

#[derive(Deserialize, Debug)]
pub struct Extras {
    pub jargon: Vec<Term>,
    pub quotes: Vec<String>,
}

impl Item {
    /// Every markable part in index order: paragraphs, then table cells, then bars.
    pub fn parts(&self) -> Vec<&Part> {
        self.paras
            .iter()
            .flatten()
            .chain(self.rows.iter().flatten())
            .chain(self.bars.iter())
            .collect()
    }

    pub fn trap_index(&self, id: &str) -> Option<usize> {
        self.traps.iter().position(|t| t.id == id)
    }
}

/// The data files, in the order the game reads them: five days, then the extras.
pub const DATA_FILES: [&str; 6] = ["monday", "tuesday", "wednesday", "thursday", "friday", "extras"];

/// A hash of every data file, worked out while compiling. The game adds it to each
/// file's URL, so a browser never pairs a new build with cached old text. Only the
/// hash ends up in the game file, never the text.
pub const DATA_VERSION: u64 = {
    const FILES: [&[u8]; 6] = [
        include_bytes!("../data/monday.json"),
        include_bytes!("../data/tuesday.json"),
        include_bytes!("../data/wednesday.json"),
        include_bytes!("../data/thursday.json"),
        include_bytes!("../data/friday.json"),
        include_bytes!("../data/extras.json"),
    ];
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    let mut f = 0;
    while f < FILES.len() {
        let mut i = 0;
        while i < FILES[f].len() {
            h ^= FILES[f][i] as u64;
            h = h.wrapping_mul(0x0100_0000_01b3);
            i += 1;
        }
        f += 1;
    }
    h
};

/// The text of each data file. In the browser, main() fetches them from data/ before
/// the game starts, which keeps the story out of the WebAssembly file.
pub static RAW: OnceLock<Vec<String>> = OnceLock::new();

#[cfg(test)]
const DAY_FILES: [&str; 5] = [
    include_str!("../data/monday.json"),
    include_str!("../data/tuesday.json"),
    include_str!("../data/wednesday.json"),
    include_str!("../data/thursday.json"),
    include_str!("../data/friday.json"),
];

#[cfg(test)]
fn raw(i: usize) -> &'static str {
    if i < DAY_FILES.len() { DAY_FILES[i] } else { include_str!("../data/extras.json") }
}

#[cfg(not(test))]
fn raw(i: usize) -> &'static str {
    RAW.get().expect("data files are loaded before the game starts")[i].as_str()
}

pub static DAYS: LazyLock<Vec<DayData>> =
    LazyLock::new(|| (0..5).map(|i| serde_json::from_str(raw(i)).expect("day JSON is valid")).collect());

pub static EXTRAS: LazyLock<Extras> =
    LazyLock::new(|| serde_json::from_str(raw(5)).expect("extras JSON is valid"));

pub fn total_traps() -> usize {
    DAYS.iter().flat_map(|d| &d.items).map(|i| i.traps.len()).sum()
}

/// The facilitator walkthrough, built from the same JSON the game reads.
#[cfg(test)]
pub fn walkthrough_markdown() -> String {
    let mut out = String::from(
        "# A Week at Fernway: facilitator walkthrough\n\n\
         Generated from `data/*.json` by `cargo test`. Edit the JSON, then run \
         `FERNWAY_WRITE_WALKTHROUGH=1 cargo test walkthrough` to refresh this file.\n\n\
         Each item lists the steps a player should take, the best choice, and why it is \
         the right call for a small nonprofit. Every problem (trap) has its own reason.\n",
    );
    for day in DAYS.iter() {
        out.push_str(&format!("\n## {}: {}\n\n{}\n", day.name, day.title, day.guide_morning));
        for (n, item) in day.items.iter().enumerate() {
            if let Some(sig) = day.signature.as_ref().filter(|s| s.before_id.as_deref() == Some(&item.id)) {
                push_scene(&mut out, sig);
            }
            out.push_str(&format!("\n### Item {}: {}\n\n", n + 1, item.title));
            for (k, step) in item.guide_steps.iter().enumerate() {
                out.push_str(&format!("{}. {}\n", k + 1, step));
            }
            out.push_str(&format!("\n**Best choice:** {}\n\n**Why:** {}\n", item.best_choice, item.why));
            if !item.traps.is_empty() {
                out.push_str("\nProblems to catch:\n\n");
                for t in &item.traps {
                    out.push_str(&format!("- **{}.** {} Fix: {}\n", t.name, t.why, t.fix));
                }
            }
            if let Some(sig) = day.signature.as_ref().filter(|s| s.after_id.as_deref() == Some(&item.id)) {
                push_scene(&mut out, sig);
            }
        }
    }
    out
}

#[cfg(test)]
fn push_scene(out: &mut String, sig: &Signature) {
    out.push_str(&format!("\n### Scene: {}\n\n", sig.title));
    for (k, step) in sig.guide_steps.iter().enumerate() {
        out.push_str(&format!("{}. {}\n", k + 1, step));
    }
    out.push_str(&format!("\n**Best choice:** {}\n\n**Why:** {}\n", sig.best_choice, sig.why));
    if let Some(handoff) = &sig.incomplete_handoff {
        out.push_str(&format!("\nIf Wednesday supplied no gift ID: {} {}\n", handoff.best_choice, handoff.why));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_item_trap_and_scene_has_guide_text() {
        for d in DAYS.iter() {
            assert!(!d.guide_morning.trim().is_empty(), "{}: no guide_morning", d.id);
            for item in &d.items {
                assert!(!item.guide_steps.is_empty(), "{}/{}: no guide_steps", d.id, item.id);
                assert!(item.guide_steps.iter().all(|s| !s.trim().is_empty()));
                assert!(!item.best_choice.trim().is_empty(), "{}/{}: no best_choice", d.id, item.id);
                assert!(!item.why.trim().is_empty(), "{}/{}: no why", d.id, item.id);
                for t in &item.traps {
                    assert!(!t.why.trim().is_empty(), "{}/{}: trap {} has no why", d.id, item.id, t.id);
                }
                let stamp = if item.traps.is_empty() { "Approve" } else { "Send back" };
                assert!(item.best_choice.contains(stamp), "{}/{}: best_choice should name {stamp}", d.id, item.id);
            }
            let s = d.signature.as_ref().expect("every day has a scene");
            assert!(!s.guide_steps.is_empty() && !s.best_choice.is_empty() && !s.why.is_empty(), "{}: scene guide", d.id);
        }
    }

    #[test]
    fn walkthrough_file_is_up_to_date() {
        let md = walkthrough_markdown();
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/WALKTHROUGH.md");
        if std::env::var("FERNWAY_WRITE_WALKTHROUGH").is_ok() {
            std::fs::write(path, &md).unwrap();
        }
        let on_disk = std::fs::read_to_string(path).unwrap_or_default();
        assert_eq!(on_disk, md, "WALKTHROUGH.md is stale: run FERNWAY_WRITE_WALKTHROUGH=1 cargo test walkthrough");
        assert_eq!(md.matches("**Why:**").count(), 18 + 5);
    }

    #[test]
    fn all_files_parse() {
        assert_eq!(DAYS.len(), 5);
        assert!(EXTRAS.jargon.len() >= 6);
        assert!(!EXTRAS.quotes.is_empty());
    }

    #[test]
    fn trap_counts_match_brief_plus_margaret() {
        let per_day: Vec<usize> = DAYS
            .iter()
            .map(|d| d.items.iter().map(|i| i.traps.len()).sum())
            .collect();
        // Brief: 5, 9, 7, 6, 6. Wednesday keeps the 3-trap Margaret email on top.
        // Friday adds the 2-trap voicemail item (voice clone, bank details by email).
        assert_eq!(per_day, vec![5, 9, 10, 6, 8]);
        assert_eq!(total_traps(), 38);
    }

    #[test]
    fn every_trap_is_reachable_and_every_reference_exists() {
        for d in DAYS.iter() {
            assert!((3..=4).contains(&d.items.len()), "{} has {} items", d.id, d.items.len());
            for item in &d.items {
                let parts = item.parts();
                for p in &parts {
                    if let Some(t) = &p.trap {
                        assert!(item.trap_index(t).is_some(), "{}/{}: unknown trap {t}", d.id, item.id);
                    }
                }
                for t in &item.traps {
                    assert!(
                        parts.iter().any(|p| p.trap.as_deref() == Some(&t.id)),
                        "{}/{}: trap {} has no part",
                        d.id,
                        item.id,
                        t.id
                    );
                    assert_eq!(t.comic.len(), 3, "{}/{}: comic needs 3 panels", d.id, t.id);
                }
                if item.kind == "chart" {
                    assert!(item.bars.iter().all(|b| b.value.is_some()));
                }
            }
            if let Some(s) = &d.signature {
                let anchor = match (&s.before_id, &s.after_id) {
                    (Some(id), None) | (None, Some(id)) => id,
                    _ => panic!("{}: scene needs exactly one of before_id/after_id", d.id),
                };
                assert!(
                    d.items.iter().any(|i| &i.id == anchor),
                    "{}: scene anchor '{anchor}' is not an item id",
                    d.id
                );
                assert!(s.choices.iter().any(|c| c.good));
            }
        }
    }

    #[test]
    fn tuesday_budget_really_adds_to_365750() {
        let budget = DAYS[1].items.iter().find(|i| i.id == "budget").unwrap();
        let sum: u64 = budget.rows[..budget.rows.len() - 1]
            .iter()
            .map(|r| r[1].text.chars().filter(|c| c.is_ascii_digit()).collect::<String>().parse::<u64>().unwrap())
            .sum();
        assert_eq!(sum, 365_750);
    }

    #[test]
    fn wednesday_groups_add_to_322() {
        let list = DAYS[2].items.iter().find(|i| i.id == "winback-list").unwrap();
        let sum: u32 = list.rows.iter().map(|r| r[1].text.parse::<u32>().unwrap()).sum();
        assert_eq!(sum, 322);
    }

    #[test]
    fn clean_receipt_matches_the_visible_gift_record_and_fund() {
        let item = DAYS[4].items.iter().find(|i| i.id == "sample-letter").unwrap();
        let draft = item.paras.iter().flatten().map(|p| p.text.as_str()).collect::<Vec<_>>().join(" ");
        let source = item.reference.iter().map(|(_, v)| v.as_str()).collect::<Vec<_>>().join(" ");
        assert!(item.traps.is_empty());
        for field in ["G-51978", "FW-10127", "2026-11-02", "$50", "Online - card", "General Operating", "FMV $0"] {
            assert!(source.contains(field), "source missing {field}");
        }
        for field in ["$50", "card", "November 2", "general operating", "No goods or services"] {
            assert!(draft.contains(field), "draft missing {field}");
        }
    }

    const BANNED: [&str; 8] =
        ["delve", "tapestry", "landscape", "transformative", "seamless", "leverage", "robust", "in today's"];
    /// (phrase, reason): a banned word is allowed when it sits inside this phrase.
    const ALLOWED: [(&str, &str); 2] = [
        ("rapidly evolving landscape", "Frond and the guide quote Pip's planted opening cliche"),
        ("'delve'", "Pip's joke about its own tic, in the same planted-mistake item"),
    ];

    fn collect(v: &serde_json::Value, strings: &mut Vec<String>, traps: &mut Vec<String>) {
        use serde_json::Value::*;
        match v {
            String(s) => strings.push(s.to_lowercase()),
            Array(a) => a.iter().for_each(|x| collect(x, strings, traps)),
            Object(o) if o.contains_key("trap") && o.contains_key("text") => {
                if let Some(t) = o["text"].as_str() {
                    traps.push(t.to_lowercase());
                }
            }
            Object(o) => o.values().for_each(|x| collect(x, strings, traps)),
            _ => {}
        }
    }

    #[test]
    fn player_facing_text_has_no_banned_words() {
        let (mut strings, mut traps) = (vec![], vec![]);
        for f in DAY_FILES.iter().copied().chain([include_str!("../data/extras.json")]) {
            collect(&serde_json::from_str(f).unwrap(), &mut strings, &mut traps);
        }
        assert!(!traps.is_empty());
        let hits: Vec<_> = strings
            .iter()
            .filter(|s| !traps.iter().any(|t| s.contains(t.as_str())))
            .flat_map(|s| BANNED.iter().filter(move |b| s.contains(**b)).map(move |b| (*b, s.as_str())))
            .filter(|(b, s)| !ALLOWED.iter().any(|(a, _)| a.contains(b) && s.contains(a)))
            .collect();
        assert!(hits.is_empty(), "banned words in story copy: {hits:#?}");
    }
}
