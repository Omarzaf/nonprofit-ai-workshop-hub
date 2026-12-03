//! Game state and rules. No browser code here, so `cargo test` covers it.

use crate::data::{Choice, DAYS, Handoff, Item, total_traps};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default, Debug)]
pub enum Stage {
    #[default]
    Title,
    Morning,
    Signature,
    Item,
    Comic,
    Review,
    Finale,
    Card,
}

#[derive(Clone, PartialEq, Serialize, Deserialize, Default, Debug)]
pub struct TrapState {
    pub found: bool,
    pub points: u32,
    /// The player approved while this trap was still in the draft.
    pub missed: bool,
}

#[derive(Clone, PartialEq, Serialize, Deserialize, Default, Debug)]
pub struct ItemState {
    pub flags: Vec<bool>,
    /// Flags placed on fine parts.
    pub wrong: u32,
    /// Fine parts already counted in `wrong`, so re-marking one does not count again.
    #[serde(default)]
    pub wrong_parts: Vec<usize>,
    pub hint: bool,
    pub traps: Vec<TrapState>,
    pub done: bool,
    #[serde(default)]
    pub unsafe_approval: bool,
    #[serde(default)]
    pub clean_hold: bool,
    #[serde(default)]
    pub skipped: bool,
}

#[derive(Clone, PartialEq, Serialize, Deserialize, Default, Debug)]
pub struct SceneReview {
    pub first: Option<usize>,
    pub submitted: Option<usize>,
    pub skipped: bool,
}

#[derive(Clone, PartialEq, Serialize, Deserialize, Debug)]
pub struct Settings {
    pub reduced_motion: bool,
    pub easy_read: bool,
    /// "Confident Pip": Frond never gives hints.
    pub confident: bool,
    /// Guided mode: a guide panel explains each step and the best choice.
    #[serde(default)]
    pub guided: bool,
    /// Single-key shortcuts (A, S, G). Off lets users avoid accidental key presses (WCAG 2.1.4).
    #[serde(default = "yes")]
    pub shortcuts: bool,
}

fn yes() -> bool {
    true
}

impl Default for Settings {
    fn default() -> Self {
        Settings { reduced_motion: false, easy_read: false, confident: false, guided: false, shortcuts: true }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize, Debug)]
pub struct Game {
    pub stage: Stage,
    pub day: usize,
    /// Position in the day's item order.
    pub pos: usize,
    /// Item order per day (shuffled on replays).
    pub order: Vec<Vec<usize>>,
    /// Item state per day, indexed by the item's position in the JSON file.
    pub items: Vec<Vec<ItemState>>,
    /// Display order of each item's table rows or chart bars (shuffled on replays).
    #[serde(default = "natural_parts")]
    pub part_order: Vec<Vec<Vec<usize>>>,
    pub sig_done: Vec<bool>,
    pub sig_choice: Option<usize>,
    /// Old saves did not distinguish completing a scene from skipping it.
    #[serde(default)]
    pub scenes: [SceneReview; 5],
    #[serde(default)]
    pub rules_version: u8,
    #[serde(default)]
    pub legacy_progress: bool,
    pub comic_trap: usize,
    pub pip: String,
    pub plays: u32,
    pub settings: Settings,
    /// Stage to return to from the title screen after a reload.
    #[serde(default)]
    pub resume: Option<Stage>,
    /// Days played with Guided mode on at any point.
    #[serde(default)]
    pub guided_days: Vec<bool>,
    /// Looking at ordinary instructions is distinct from opening the worked answer.
    #[serde(default)]
    pub answer_days: [bool; 5],
    /// Guided mode: the guide's note on the player's last red pen mark.
    #[serde(default)]
    pub guide_last: String,
}

/// One comic panel's drawing. `Prop(day)` is that day's work item.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Panel {
    Pip,
    Marisol,
    Walt,
    Frond,
    Prop(usize),
}

impl Panel {
    /// Text alternative: names only who or what is drawn.
    pub fn alt(self) -> &'static str {
        match self {
            Panel::Pip => "Pip, the AI intern",
            Panel::Marisol => "Marisol, the executive director, looking worried",
            Panel::Walt => "Walt, the board chair",
            Panel::Frond => "Frond, the fern",
            Panel::Prop(d) => ["An envelope leaving the building", "A grant proposal page", "A spreadsheet of email addresses", "A bar chart", "A donation receipt"][d],
        }
    }
}

/// Panel 3 shows whoever the third caption names first. Ana has no drawing, so she gets the prop.
pub fn comic_panels(day: usize, captions: &[String]) -> [Panel; 3] {
    let cap = captions.get(2).map_or("", |c| c.as_str());
    let at = |n: &str| {
        cap.match_indices(n)
            .find(|(i, _)| {
                let before = cap[..*i].chars().next_back();
                let after = cap[i + n.len()..].chars().next();
                !before.is_some_and(char::is_alphanumeric) && !after.is_some_and(char::is_alphanumeric)
            })
            .map(|(i, _)| i)
    };
    let third = [("Marisol", Panel::Marisol), ("Walt", Panel::Walt), ("Ana", Panel::Prop(day)), ("Frond", Panel::Frond)]
        .into_iter()
        .filter_map(|(n, p)| at(n).map(|i| (i, p)))
        .min_by_key(|(i, _)| *i)
        .map_or(if day == 3 { Panel::Walt } else { Panel::Marisol }, |(_, p)| p);
    [Panel::Pip, Panel::Prop(day), third]
}

pub const HINT_AFTER: u32 = 2;
pub const POINTS: u32 = 10;
pub const HINT_POINTS: u32 = 5;

fn part_orders(plays: u32, shuffle: fn(&mut Vec<usize>)) -> Vec<Vec<Vec<usize>>> {
    DAYS.iter()
        .map(|d| {
            d.items
                .iter()
                .map(|i| {
                    let mut o: Vec<usize> = (0..i.rows.len().max(i.bars.len())).collect();
                    if plays > 0 && i.shuffle_parts {
                        let tail = o.split_off(o.len() - i.sum_check.is_some() as usize);
                        shuffle(&mut o);
                        o.extend(tail);
                    }
                    o
                })
                .collect()
        })
        .collect()
}

/// Saves from before part shuffling load in authored order.
fn natural_parts() -> Vec<Vec<Vec<usize>>> {
    part_orders(0, |_| {})
}

impl Game {
    pub fn new(plays: u32, settings: Settings, shuffle: fn(&mut Vec<usize>)) -> Game {
        let order = DAYS
            .iter()
            .map(|d| {
                let mut o: Vec<usize> = (0..d.items.len()).collect();
                if plays > 0 {
                    shuffle(&mut o);
                }
                o
            })
            .collect();
        let items = DAYS
            .iter()
            .map(|d| {
                d.items
                    .iter()
                    .map(|i| ItemState {
                        flags: vec![false; i.parts().len()],
                        traps: vec![TrapState::default(); i.traps.len()],
                        ..Default::default()
                    })
                    .collect()
            })
            .collect();
        Game {
            stage: Stage::Title,
            day: 0,
            pos: 0,
            order,
            items,
            part_order: part_orders(plays, shuffle),
            sig_done: vec![false; DAYS.len()],
            sig_choice: None,
            scenes: Default::default(),
            rules_version: 2,
            legacy_progress: false,
            comic_trap: 0,
            pip: String::new(),
            plays,
            settings,
            resume: None,
            guided_days: vec![false; DAYS.len()],
            answer_days: [false; 5],
            guide_last: String::new(),
        }
    }

    /// Keep an older week's position and flags. A selection in an old scene is not evidence for a revised prompt.
    pub fn restore(raw: &str) -> Option<Game> {
        let mut game: Game = serde_json::from_str(raw).ok()?;
        if game.rules_version < 2 {
            game.sig_choice = None;
            game.legacy_progress = game.has_progress();
            game.guide_last.clear();
            game.rules_version = 2;
            if game.valid() && (game.stage == Stage::Item || game.resume == Some(Stage::Item)) {
                game.pip = game.item().pip.clone();
            }
        }
        game.valid().then_some(game)
    }

    /// A saved game is usable only if it matches the current content files.
    pub fn valid(&self) -> bool {
        self.day < DAYS.len()
            && self.order.len() == DAYS.len()
            && self.items.len() == DAYS.len()
            && self.sig_done.len() == DAYS.len()
            && self.part_order.len() == DAYS.len()
            && DAYS.iter().enumerate().all(|(d, day)| {
                self.order[d].len() == day.items.len()
                    && (0..day.items.len()).all(|i| self.order[d].contains(&i))
                    && self.items[d].len() == day.items.len()
                    && self.part_order[d].len() == day.items.len()
                    && day.items.iter().zip(&self.part_order[d]).all(|(i, o)| {
                        let n = i.rows.len().max(i.bars.len());
                        o.len() == n && (0..n).all(|k| o.contains(&k))
                    })
                    && day.items.iter().zip(&self.items[d]).all(|(i, s)| {
                        s.flags.len() == i.parts().len() && s.traps.len() == i.traps.len()
                    })
            })
            && self.pos <= DAYS[self.day].items.len()
            && self.sig_choice.is_none_or(|c| c < self.scene_choices(self.day).len())
            && self.scenes.iter().zip(DAYS.iter()).all(|(record, day)| {
                [record.first, record.submitted].into_iter().flatten().all(|c|
                    day.signature.as_ref().is_some_and(|s| c < s.choices.len()))
            })
            && (self.stage != Stage::Comic
                || (self.pos < self.order[self.day].len() && self.comic_trap < self.item().traps.len()))
    }

    pub fn has_progress(&self) -> bool {
        self.items.iter().flatten().any(|s| s.done || s.flags.iter().any(|f| *f))
            || self.day > 0
            || self.sig_done.iter().any(|s| *s)
    }

    pub fn item_index(&self) -> usize {
        self.order[self.day][self.pos.min(self.order[self.day].len() - 1)]
    }

    pub fn item(&self) -> &'static Item {
        &DAYS[self.day].items[self.item_index()]
    }

    pub fn cur(&self) -> &ItemState {
        &self.items[self.day][self.item_index()]
    }

    fn cur_mut(&mut self) -> &mut ItemState {
        let (d, i) = (self.day, self.item_index());
        &mut self.items[d][i]
    }

    fn remaining(&self) -> Vec<usize> {
        self.cur()
            .traps
            .iter()
            .enumerate()
            .filter(|(_, t)| !t.found)
            .map(|(i, _)| i)
            .collect()
    }

    /// Red pen on part `part` of the current item. Returns text to announce.
    pub fn flag(&mut self, part: usize) -> String {
        if self.stage != Stage::Item || self.cur().done {
            return String::new();
        }
        let item = self.item();
        let parts = item.parts();
        let Some(p) = parts.get(part) else { return String::new() };
        let confident = self.settings.confident;
        if let Some(tid) = &p.trap {
            let ti = item.trap_index(tid).expect("trap ids are checked by tests");
            let st = self.cur_mut();
            st.flags[part] = true;
            if st.traps[ti].found {
                self.pip = format!("You already caught that one: {}.", item.traps[ti].name);
                return format!("Already marked. {}", self.pip);
            }
            let points = if st.traps[ti].missed {
                0
            } else if st.hint {
                HINT_POINTS
            } else {
                POINTS
            };
            st.traps[ti].found = true;
            st.traps[ti].points = points;
            self.pip = item.traps[ti].sorry.clone();
            self.guide_last = format!("Right call: {}. {}", item.traps[ti].name, item.traps[ti].why);
            format!(
                "Marked: {}. Problem found: {}. Plus {points} points. Pip says: {}",
                p.text.trim_end_matches(['.', ',']),
                item.traps[ti].name,
                self.pip
            )
        } else {
            let st = self.cur_mut();
            st.flags[part] = !st.flags[part];
            if !st.flags[part] {
                self.pip = "Red pen mark removed.".into();
                return format!("Mark removed: {}", p.text);
            }
            if !st.wrong_parts.contains(&part) {
                st.wrong_parts.push(part);
                st.wrong += 1;
            }
            let hint_now = st.wrong >= HINT_AFTER && !st.hint && !confident;
            if hint_now {
                st.hint = true;
            }
            self.pip = p
                .note
                .clone()
                .unwrap_or_else(|| "I checked that part against the source. It matches the record.".into());
            self.guide_last = format!(
                "That one is fine. Its first red mark costs 2 review points. {} Unmark it and keep comparing with the record.",
                p.note.as_deref().unwrap_or("It matches the source.")
            );
            let mut msg = format!("Unsupported mark: {}. Each distinct unsupported mark costs 2 review points. Pip says: {}", p.text.trim_end_matches(['.', ',']), self.pip);
            if hint_now {
                msg.push_str(&format!(" Frond has a hint: {}", item.hint));
            }
            msg
        }
    }

    pub fn send_back(&mut self) -> String {
        if self.stage != Stage::Item {
            return String::new();
        }
        let item = self.item();
        let remaining = self.remaining();
        if item.traps.is_empty() {
            self.cur_mut().clean_hold = true;
            self.pip = "The draft matches its record. Returning it delayed a clean draft and costs 5 review points once. Approve it for human review.".into();
            return format!("Pip says: {}", self.pip);
        }
        if remaining.is_empty() {
            return self.complete("Sent back. Pip fixes everything you marked.");
        }
        let found = item.traps.len() - remaining.len();
        self.pip = if found == 0 {
            "Send it back... but what should I fix? Mark the problem with your red pen first.".into()
        } else {
            format!("I fixed the {found} you marked. I'm not sure that's everything, though. Want another look?")
        };
        format!("Pip says: {}", self.pip)
    }

    pub fn approve(&mut self) -> String {
        if self.stage != Stage::Item {
            return String::new();
        }
        let remaining = self.remaining();
        if self.item().traps.is_empty() {
            return self.complete("Approved.");
        }
        self.cur_mut().unsafe_approval = true;
        self.comic_trap = remaining.first().copied().unwrap_or(0);
        for trap in &mut self.cur_mut().traps {
            trap.missed = true;
            trap.points = 0;
        }
        self.stage = Stage::Comic;
        "Approved an uncorrected draft. A red mark describes a needed fix. Only Send back asks Pip to make it. This draft earns no points. Rewind to repair the decision.".into()
    }

    pub fn rewind(&mut self) -> String {
        self.stage = Stage::Item;
        self.pip = "Rewound! The draft is back on your desk. What did I get wrong?".into();
        "Rewound to the draft. Problems you approved now score 0 points when you find them.".into()
    }

    pub fn skip_item(&mut self) -> String {
        if !matches!(self.stage, Stage::Item | Stage::Comic) {
            return String::new();
        }
        self.cur_mut().skipped = true;
        for t in self.remaining() {
            self.cur_mut().traps[t].missed = true;
        }
        self.complete("Item skipped. Any problems left in it count as missed.")
    }

    fn complete(&mut self, msg: &str) -> String {
        self.cur_mut().done = true;
        self.guide_last.clear();
        self.pos += 1;
        self.route();
        format!("{msg} {}", self.where_now())
    }

    fn route(&mut self) {
        let day = &DAYS[self.day];
        let n = day.items.len();
        if let Some(sig) = &day.signature {
            let id = |p: usize| day.items[self.order[self.day][p]].id.as_str();
            let at = (self.pos < n && sig.before_id.as_deref() == Some(id(self.pos)))
                || (self.pos > 0 && sig.after_id.as_deref() == Some(id(self.pos - 1)));
            if at && !self.sig_done[self.day] {
                self.stage = Stage::Signature;
                self.sig_choice = None;
                return;
            }
        }
        if self.pos < n {
            self.stage = Stage::Item;
            self.pip = self.item().pip.clone();
        } else {
            self.stage = Stage::Review;
        }
    }

    pub fn where_now(&self) -> String {
        let day = &DAYS[self.day];
        match self.stage {
            Stage::Item => format!(
                "{}, item {} of {}: {}.",
                day.name,
                self.pos + 1,
                day.items.len(),
                self.item().title
            ),
            Stage::Signature => format!("Scene: {}.", day.signature.as_ref().map(|s| s.title.as_str()).unwrap_or("")),
            Stage::Review => format!("{} review.", day.name),
            _ => String::new(),
        }
    }

    /// Records that the current day was played with the guide on.
    pub fn note_guided(&mut self) {
        let in_day = !matches!(self.stage, Stage::Title | Stage::Finale | Stage::Card);
        if self.settings.guided && in_day {
            if self.guided_days.len() != DAYS.len() {
                self.guided_days = vec![false; DAYS.len()];
            }
            self.guided_days[self.day] = true;
        }
    }

    pub fn guided_day(&self, d: usize) -> bool {
        self.guided_days.get(d).copied().unwrap_or(false)
    }

    pub fn start_day(&mut self) -> String {
        self.pos = 0;
        self.guide_last.clear();
        self.route();
        self.where_now()
    }

    pub fn choose(&mut self, c: usize) -> String {
        let choices = self.scene_choices(self.day);
        if self.stage != Stage::Signature || c >= choices.len() {
            return String::new();
        }
        self.scenes[self.day].first.get_or_insert(c);
        self.sig_choice = Some(c);
        choices[c].response.clone()
    }

    pub fn sig_continue(&mut self) -> String {
        if self.stage != Stage::Signature || !self.sig_choice.is_some_and(|c| self.scene_choices(self.day).get(c).is_some_and(|v| v.good)) {
            return "Choose a supported action, or skip this scene without credit.".into();
        }
        self.scenes[self.day].submitted = self.sig_choice;
        self.finish_scene()
    }

    pub fn skip_scene(&mut self) -> String {
        if self.stage != Stage::Signature {
            return String::new();
        }
        self.scenes[self.day].skipped = true;
        self.finish_scene()
    }

    fn finish_scene(&mut self) -> String {
        self.sig_done[self.day] = true;
        self.sig_choice = None;
        self.route();
        self.where_now()
    }

    pub fn stewardship_note(&self) -> &'static str {
        match self.scenes[2].submitted {
            Some(2) => "Wednesday attached FW-10249 and G-51986, recorded a 29 October stock gift and suppressed the win-back. Stewardship can ask the custodian for the security and share count to finish the draft acknowledgment.",
            Some(1) => "Wednesday held the win-back, but the ticket has no transaction ID. Stewardship must reopen the two 3 November exports, find the gift by constituent ID, and attach the evidence before requesting its description.",
            _ => "There is no usable Wednesday ticket. Stewardship must pause the appeal and match the constituent to the gift export before deciding how to acknowledge it.",
        }
    }

    pub fn incomplete_handoff(&self, d: usize) -> Option<&'static Handoff> {
        DAYS[d].signature.as_ref()?.incomplete_handoff.as_ref().filter(|_| self.scenes[2].submitted != Some(2))
    }

    pub fn scene_choices(&self, d: usize) -> &'static [Choice] {
        if let Some(branch) = self.incomplete_handoff(d) {
            &branch.choices
        } else {
            DAYS[d].signature.as_ref().map_or(&[], |s| s.choices.as_slice())
        }
    }

    pub fn review_next(&mut self) {
        if self.day + 1 < DAYS.len() {
            self.day += 1;
            self.pos = 0;
            self.stage = Stage::Morning;
        } else {
            self.stage = Stage::Finale;
        }
    }

    // ---- Scores ----

    fn all_traps(&self) -> impl Iterator<Item = &TrapState> {
        self.items.iter().flatten().flat_map(|s| s.traps.iter())
    }

    pub fn score(&self) -> u32 {
        (0..DAYS.len()).map(|d| self.day_stats(d).points).sum()
    }

    /// Traps found for points (before approving).
    pub fn caught(&self) -> usize {
        (0..DAYS.len()).map(|d| self.day_stats(d).caught).sum()
    }

    pub fn missed(&self) -> usize {
        self.all_traps().filter(|t| t.missed).count()
    }

    pub fn day_stats(&self, d: usize) -> DayStats {
        let traps: Vec<&TrapState> = self.items[d].iter().flat_map(|s| s.traps.iter()).collect();
        let items = &self.items[d];
        let false_marks = items.iter().map(|s| s.wrong).sum::<u32>();
        let clean_holds = items.iter().filter(|s| s.clean_hold).count();
        let skipped = items.iter().filter(|s| s.skipped).count();
        let scene_skipped = self.scenes[d].skipped;
        let first_scene_miss = self.scenes[d].first.is_some_and(|c| !self.scene_choices(d)[c].good);
        let usable = || items.iter().filter(|s| !s.skipped && !s.unsafe_approval).flat_map(|s| &s.traps);
        let raw: u32 = usable().map(|t| t.points).sum();
        let deductions = 2 * false_marks + 5 * (clean_holds + skipped + usize::from(scene_skipped) + usize::from(first_scene_miss)) as u32;
        DayStats {
            total: traps.len(),
            caught: usable().filter(|t| t.found && t.points > 0).count(),
            missed: traps.iter().filter(|t| t.missed).count(),
            points: raw.saturating_sub(deductions),
            finished: self.items[d].iter().all(|s| s.done),
            false_marks,
            clean_holds,
            skipped,
            unsafe_approvals: items.iter().filter(|s| s.unsafe_approval).count(),
            scene_skipped,
            first_scene_miss,
        }
    }

    pub fn badge_earned(&self, d: usize) -> bool {
        let s = self.day_stats(d);
        s.finished && s.caught == s.total && s.false_marks == 0 && s.clean_holds == 0 && s.skipped == 0
            && s.unsafe_approvals == 0 && !s.first_scene_miss && self.scenes[d].submitted.is_some()
    }

    pub fn gold_pot(&self) -> bool {
        self.score() * 3 >= (total_traps() as u32 * POINTS) * 2
            && self.items.iter().flatten().all(|s| s.done && !s.unsafe_approval && !s.skipped)
            && self.scenes.iter().enumerate().all(|(d, s)| s.submitted.is_some() && !self.day_stats(d).first_scene_miss)
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct DayStats {
    pub total: usize,
    pub caught: usize,
    pub missed: usize,
    pub points: u32,
    pub finished: bool,
    pub false_marks: u32,
    pub clean_holds: usize,
    pub skipped: usize,
    pub unsafe_approvals: usize,
    pub scene_skipped: bool,
    pub first_scene_miss: bool,
}

#[cfg(test)]
mod tests {
    use super::*;

    fn no_shuffle(_: &mut Vec<usize>) {}

    fn part_of(g: &Game, trap: Option<&str>) -> usize {
        g.item().parts().iter().position(|p| p.trap.as_deref() == trap).unwrap()
    }

    fn started() -> Game {
        let mut g = Game::new(0, Settings::default(), no_shuffle);
        g.stage = Stage::Morning;
        g.start_day();
        g
    }

    #[test]
    fn catching_a_trap_scores_ten() {
        let mut g = started();
        assert_eq!(g.stage, Stage::Item);
        let p = part_of(&g, Some("personal-account"));
        g.flag(p);
        assert_eq!(g.score(), 10);
        assert!(g.pip.contains("Free personal accounts"));
        g.send_back();
        assert!(g.items[0][0].done);
        assert_eq!(g.stage, Stage::Item);
        assert_eq!(g.pos, 1);
    }

    #[test]
    fn two_wrong_flags_show_hint_and_halve_points() {
        let mut g = started();
        let fine: Vec<usize> = g
            .item()
            .parts()
            .iter()
            .enumerate()
            .filter(|(_, p)| p.trap.is_none())
            .map(|(i, _)| i)
            .collect();
        g.flag(fine[0]);
        assert!(!g.cur().hint);
        let msg = g.flag(fine[1]);
        assert!(g.cur().hint);
        assert!(msg.contains("Frond has a hint"));
        g.flag(part_of(&g, Some("personal-account")));
        assert_eq!(g.score(), 1); // 5 after the hint, minus two distinct unsupported marks.
    }

    #[test]
    fn re_marking_the_same_fine_part_counts_once() {
        let mut g = started();
        let p = part_of(&g, None);
        g.flag(p);
        g.flag(p);
        g.flag(p);
        assert_eq!(g.cur().wrong, 1);
        assert!(!g.cur().hint);
    }

    #[test]
    fn confident_pip_never_hints() {
        let mut g = started();
        g.settings.confident = true;
        let p = part_of(&g, None);
        for _ in 0..5 {
            g.flag(p);
        }
        assert!(!g.cur().hint);
    }

    #[test]
    fn approving_a_trap_plays_comic_then_rewind_scores_zero() {
        let mut g = started();
        g.approve();
        assert_eq!(g.stage, Stage::Comic);
        assert_eq!(g.missed(), 1);
        g.rewind();
        assert_eq!(g.stage, Stage::Item);
        g.flag(part_of(&g, Some("personal-account")));
        assert_eq!(g.score(), 0);
        g.send_back();
        assert!(g.items[0][0].done);
        assert!(!g.badge_earned(0));
    }

    #[test]
    fn send_back_without_all_traps_stays_on_item() {
        let mut g = started();
        g.send_back();
        assert_eq!(g.stage, Stage::Item);
        assert!(!g.cur().done);
    }

    #[test]
    fn signature_plays_before_its_item_then_review_after_last() {
        let mut g = started();
        // Monday's plugs scene plays before position 2.
        for _ in 0..2 {
            g.skip_item();
        }
        assert_eq!(g.stage, Stage::Signature);
        g.choose(2);
        g.sig_continue();
        assert_eq!(g.stage, Stage::Item);
        assert_eq!(g.pos, 2);
        g.skip_item();
        g.skip_item();
        assert_eq!(g.stage, Stage::Review);
        g.review_next();
        assert_eq!((g.stage, g.day), (Stage::Morning, 1));
    }

    #[test]
    fn friday_signature_after_settings_and_finale_after_friday() {
        let mut g = started();
        g.day = 4;
        g.start_day();
        g.skip_item();
        g.skip_item();
        assert_eq!(g.stage, Stage::Signature);
        g.skip_scene();
        g.skip_item(); // voicemail
        g.approve(); // clean sample letter
        assert_eq!(g.stage, Stage::Review);
        g.review_next();
        assert_eq!(g.stage, Stage::Finale);
    }

    #[test]
    fn perfect_week_gets_gold_pot_and_all_badges() {
        let mut g = Game::new(0, Settings::default(), no_shuffle);
        for d in 0..DAYS.len() {
            g.day = d;
            g.stage = Stage::Morning;
            g.start_day();
            while g.stage != Stage::Review {
                if g.stage == Stage::Signature {
                    g.choose(g.scene_choices(d).iter().position(|c| c.good).unwrap());
                    g.sig_continue();
                    continue;
                }
                let item = g.item();
                for t in &item.traps {
                    g.flag(item.parts().iter().position(|p| p.trap.as_deref() == Some(&t.id)).unwrap());
                }
                if item.traps.is_empty() {
                    g.approve();
                } else {
                    g.send_back();
                }
            }
        }
        assert_eq!(g.score(), 380);
        assert_eq!(g.caught(), 38);
        assert!(g.gold_pot());
        assert!((0..5).all(|d| g.badge_earned(d)));
        assert!(g.valid());
        let json = serde_json::to_string(&g).unwrap();
        let back: Game = serde_json::from_str(&json).unwrap();
        assert_eq!(back, g);
    }

    #[test]
    fn blanket_flagging_approval_and_skips_do_not_earn_credit() {
        let mut g = started();
        g.settings.confident = true;
        for d in 0..DAYS.len() {
            g.day = d;
            g.start_day();
            while g.stage != Stage::Review {
                if g.stage == Stage::Signature {
                    g.skip_scene();
                    continue;
                }
                for p in 0..g.item().parts().len() {
                    g.flag(p);
                }
                g.approve();
                if g.stage == Stage::Comic {
                    g.rewind();
                    g.send_back();
                }
            }
            assert!(g.day_stats(d).false_marks > 0);
            assert!(g.day_stats(d).unsafe_approvals > 0);
            assert!(!g.badge_earned(d));
        }
        assert_eq!(g.score(), 0);
        assert_eq!(g.caught(), 0);
        assert!(!g.gold_pot());
    }

    #[test]
    fn skipped_or_held_clean_drafts_and_skipped_scenes_count_separately() {
        let mut g = started();
        g.day = 4;
        g.start_day();
        for t in &g.item().traps {
            g.flag(part_of(&g, Some(&t.id)));
        }
        g.send_back();
        let first = g.score();
        g.skip_item();
        assert_eq!(g.score(), first - 5);
        g.choose(0);
        g.skip_scene();
        assert!(g.scenes[4].submitted.is_none());
        assert_eq!(g.score(), first - 10);
        g.skip_item();
        g.send_back();
        g.send_back();
        g.approve();
        let s = g.day_stats(4);
        assert_eq!((s.clean_holds, s.unsafe_approvals, s.skipped), (1, 0, 2));
        assert_eq!(g.score(), first - 20);
        assert!(!g.badge_earned(4));
    }

    #[test]
    fn gift_handoff_survives_reload_and_changes_the_friday_assignment() {
        for submitted in [None, Some(1), Some(2)] {
            let mut g = started();
            g.day = 2;
            g.start_day();
            g.skip_item();
            assert_eq!(g.stage, Stage::Signature);
            g.choose(0);
            g.sig_continue();
            assert_eq!(g.stage, Stage::Signature);
            if let Some(c) = submitted {
                g.choose(c);
                g.sig_continue();
            } else {
                g.skip_scene();
            }
            let saved = Game::restore(&serde_json::to_string(&g).unwrap()).unwrap();
            assert_eq!(saved.scenes[2].first, Some(0));
            assert_eq!(saved.scenes[2].submitted, submitted);
            assert_eq!(saved.incomplete_handoff(4).is_some(), submitted != Some(2));
            let task = &saved.scene_choices(4)[0].label;
            assert_eq!(task.contains("custodian"), submitted == Some(2));
            assert!(saved.scene_choices(4)[0].good);
        }
    }

    #[test]
    fn old_mid_scene_save_resumes_without_treating_old_answer_as_new_evidence() {
        let mut g = started();
        g.day = 3;
        g.start_day();
        let mut json = serde_json::to_value(&g).unwrap();
        json.as_object_mut().unwrap().remove("rules_version");
        json.as_object_mut().unwrap().remove("scenes");
        json["sig_choice"] = 1.into();
        let loaded = Game::restore(&json.to_string()).unwrap();
        assert!(loaded.legacy_progress);
        assert_eq!(loaded.stage, Stage::Signature);
        assert_eq!(loaded.sig_choice, None);
        assert_eq!(loaded.settings, g.settings);
        assert!(!loaded.badge_earned(3));
    }

    #[test]
    fn guided_mode_marks_the_day_and_explains_marks() {
        let mut g = started();
        g.settings.guided = true;
        g.note_guided();
        assert!(g.guided_day(0));
        assert!(!g.guided_day(1));
        g.flag(part_of(&g, None));
        assert!(g.guide_last.starts_with("That one is fine"));
        g.flag(part_of(&g, Some("personal-account")));
        assert!(g.guide_last.starts_with("Right call: Donor data in a personal account."));
        g.send_back();
        assert!(g.guide_last.is_empty());
    }

    #[test]
    fn old_saves_without_guide_fields_still_load() {
        let g = Game::new(0, Settings::default(), no_shuffle);
        let mut v: serde_json::Value = serde_json::to_value(&g).unwrap();
        v.as_object_mut().unwrap().remove("guided_days");
        v.as_object_mut().unwrap().remove("guide_last");
        v["settings"].as_object_mut().unwrap().remove("guided");
        let back: Game = serde_json::from_value(v).unwrap();
        assert!(back.valid());
        assert!(!back.guided_day(0));
    }

    #[test]
    fn shortcuts_default_on_and_survive_a_save() {
        let mut g = Game::new(0, Settings::default(), no_shuffle);
        assert!(g.settings.shortcuts);
        g.settings.shortcuts = false;
        let back: Game = serde_json::from_str(&serde_json::to_string(&g).unwrap()).unwrap();
        assert!(!back.settings.shortcuts);
        let mut v = serde_json::to_value(&g).unwrap();
        v["settings"].as_object_mut().unwrap().remove("shortcuts");
        let old: Game = serde_json::from_value(v).unwrap();
        assert!(old.settings.shortcuts);
    }

    #[test]
    fn replay_shuffles_with_given_function() {
        fn reverse(v: &mut Vec<usize>) {
            v.reverse()
        }
        let g = Game::new(1, Settings::default(), reverse);
        assert_eq!(g.order[0], vec![3, 2, 1, 0]);
        assert!(g.valid());
    }

    fn reverse(v: &mut Vec<usize>) {
        v.reverse()
    }

    fn orders(g: &Game, day: usize, id: &str) -> Vec<usize> {
        g.part_order[day][DAYS[day].items.iter().position(|i| i.id == id).unwrap()].clone()
    }

    #[test]
    fn replay_reorders_rows_and_bars_but_keeps_totals_and_ordered_tables_fixed() {
        let g = Game::new(1, Settings::default(), reverse);
        assert_eq!(orders(&g, 1, "budget"), vec![4, 3, 2, 1, 0, 5]); // total row stays last
        assert_eq!(orders(&g, 2, "winback-list"), vec![7, 6, 5, 4, 3, 2, 1, 0]);
        assert_eq!(orders(&g, 3, "chart"), vec![3, 2, 1, 0]);
        for (d, id) in [(3, "linkedin"), (4, "gifts"), (1, "workplan")] {
            assert_eq!(orders(&g, d, id), (0..orders(&g, d, id).len()).collect::<Vec<_>>(), "{id} is ordered");
        }
        assert!(g.valid());
        let first = Game::new(0, Settings::default(), reverse);
        assert_eq!(orders(&first, 3, "chart"), vec![0, 1, 2, 3]);
        // The flagged part is addressed by its authored index, so it follows its content.
        let chart = &DAYS[3].items[0];
        let bar = chart.bars.iter().position(|b| b.trap.as_deref() == Some("contracts")).unwrap();
        assert_eq!(orders(&g, 3, "chart").iter().position(|&k| k == bar), Some(3));
        assert_eq!(chart.parts()[chart.paras.iter().map(Vec::len).sum::<usize>() + bar].text, chart.bars[bar].text);
    }

    #[test]
    fn part_order_survives_a_save_and_bad_orders_are_rejected() {
        let g = Game::new(1, Settings::default(), reverse);
        let back: Game = serde_json::from_str(&serde_json::to_string(&g).unwrap()).unwrap();
        assert!(back.valid());
        assert_eq!(back.part_order, g.part_order);
        let mut old = serde_json::to_value(&g).unwrap();
        old.as_object_mut().unwrap().remove("part_order");
        let old: Game = serde_json::from_value(old).unwrap();
        assert!(old.valid());
        assert_eq!(old.part_order[3][0], vec![0, 1, 2, 3]);
        let mut bad = g.clone();
        bad.part_order[3][0][1] = bad.part_order[3][0][0]; // duplicate
        assert!(!bad.valid());
        let mut bad = g.clone();
        bad.part_order[3][0].pop(); // wrong length
        assert!(!bad.valid());
        let mut bad = g.clone();
        bad.part_order[1][DAYS[1].items.iter().position(|i| i.id == "budget").unwrap()][0] = 99; // out of range
        assert!(!bad.valid());
    }

    #[test]
    fn scenes_follow_their_anchor_item_when_order_is_reversed() {
        fn reverse(v: &mut Vec<usize>) {
            v.reverse()
        }
        for d in 0..DAYS.len() {
            let mut g = Game::new(1, Settings::default(), reverse);
            g.day = d;
            g.start_day();
            let sig = DAYS[d].signature.as_ref().unwrap();
            let (mut prev, mut scenes) = (None::<String>, 0);
            while g.stage != Stage::Review {
                if g.stage == Stage::Signature {
                    scenes += 1;
                    let next = DAYS[d].items.get(g.order[d].get(g.pos).copied().unwrap_or(usize::MAX));
                    match (&sig.before_id, &sig.after_id) {
                        (Some(b), _) => assert_eq!(next.map(|i| &i.id), Some(b), "day {d}"),
                        (_, Some(a)) => assert_eq!(prev.as_ref(), Some(a), "day {d}"),
                        _ => unreachable!(),
                    }
                    g.skip_scene();
                } else {
                    prev = Some(g.item().id.clone());
                    g.skip_item();
                }
            }
            assert_eq!(scenes, 1, "day {d}");
        }
    }

    #[test]
    fn saves_with_bad_order_choice_or_comic_are_invalid() {
        let mut g = started();
        g.approve();
        assert_eq!(g.stage, Stage::Comic);
        assert!(g.valid());
        let mut bad = g.clone();
        bad.order[0][1] = bad.order[0][0]; // duplicate index
        assert!(!bad.valid());
        let mut bad = g.clone();
        bad.order[0][0] = 99; // out of range
        assert!(!bad.valid());
        let mut bad = g.clone();
        bad.sig_choice = Some(99);
        assert!(!bad.valid());
        let mut bad = g.clone();
        bad.comic_trap = 99;
        assert!(!bad.valid());
    }

    #[test]
    fn comic_panels_match_captions_and_days_differ() {
        let names = ["Pip", "Marisol", "Walt", "Ana", "Frond"];
        let mut props = vec![];
        for (d, day) in DAYS.iter().enumerate() {
            for item in &day.items {
                for t in &item.traps {
                    let p = comic_panels(d, &t.comic);
                    assert_eq!(p[0], Panel::Pip);
                    props.push((d, p[1]));
                    let alt = p.iter().map(|x| x.alt()).collect::<Vec<_>>().join(" ");
                    let drawn: Vec<&str> = names.iter().copied().filter(|n| alt.contains(n)).collect();
                    let expect = match p[2] {
                        Panel::Marisol => "Marisol",
                        Panel::Walt => "Walt",
                        Panel::Frond => "Frond",
                        _ => "",
                    };
                    assert_eq!(drawn.iter().filter(|n| **n != "Pip").copied().collect::<Vec<_>>(), if expect.is_empty() { vec![] } else { vec![expect] }, "{}/{}", day.id, t.id);
                    let first = ["Marisol", "Walt", "Ana"].into_iter().filter_map(|n| t.comic[2].find(n).map(|i| (i, n))).min();
                    if let Some((_, n)) = first {
                        assert_eq!(expect, if n == "Ana" { "" } else { n }, "{}/{}: {}", day.id, t.id, t.comic[2]);
                    }
                }
            }
        }
        props.dedup();
        assert_eq!(props.len(), 5);
        let caps = |c: &str| ["a".to_string(), "b".to_string(), c.to_string()];
        assert_eq!(comic_panels(0, &caps("Ana is sad")), [Panel::Pip, Panel::Prop(0), Panel::Prop(0)]);
        assert_eq!(comic_panels(3, &caps("nobody")), [Panel::Pip, Panel::Prop(3), Panel::Walt]);
        assert_eq!(comic_panels(1, &caps("Banana, then Frond")), [Panel::Pip, Panel::Prop(1), Panel::Frond]);
    }
}
