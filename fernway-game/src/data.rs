//! Game content, loaded from `data/*.json` at compile time.
//! Edit the JSON files to change story text, traps and answers.

use serde::Deserialize;
use std::sync::LazyLock;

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
    /// Table only: button label that adds column 2 of every row but the last.
    #[serde(default)]
    pub sum_check: Option<String>,
    pub traps: Vec<Trap>,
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
}

#[derive(Deserialize, Debug)]
pub struct Signature {
    /// Position in the day's item order this scene plays before.
    /// Equal to the item count means "after the last item".
    pub before_item: usize,
    /// "plugs", "counter", "choice", "bars" or "switch".
    pub kind: String,
    pub title: String,
    pub lines: Vec<Line>,
    pub prompt: String,
    pub choices: Vec<Choice>,
    /// Counter only: the number Pip claims before counting.
    #[serde(default)]
    pub from: Option<f64>,
    #[serde(default)]
    pub after: Vec<Line>,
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

const DAY_FILES: [&str; 5] = [
    include_str!("../data/monday.json"),
    include_str!("../data/tuesday.json"),
    include_str!("../data/wednesday.json"),
    include_str!("../data/thursday.json"),
    include_str!("../data/friday.json"),
];

pub static DAYS: LazyLock<Vec<DayData>> = LazyLock::new(|| {
    DAY_FILES
        .iter()
        .map(|s| serde_json::from_str(s).expect("day JSON is valid"))
        .collect()
});

pub static EXTRAS: LazyLock<Extras> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../data/extras.json")).expect("extras JSON is valid")
});

pub fn total_traps() -> usize {
    DAYS.iter().flat_map(|d| &d.items).map(|i| i.traps.len()).sum()
}

#[cfg(test)]
mod tests {
    use super::*;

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
        assert_eq!(per_day, vec![5, 9, 10, 6, 6]);
        assert_eq!(total_traps(), 36);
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
                assert!(s.before_item <= d.items.len());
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
}
