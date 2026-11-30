//! Flat SVG cast. Ink outline #23332A, green #2d5a3d.

use crate::state::Panel;
use leptos::prelude::*;

const INK: &str = "#23332A";

/// Pip: a mint bean with a leaf antenna and an INTERN badge.
#[component]
pub fn Pip(#[prop(default = 80)] size: u32, #[prop(default = false)] worried: bool) -> impl IntoView {
    let mouth = if worried { "M30 50 Q40 44 50 50" } else { "M30 47 Q40 56 50 47" };
    view! {
        <svg class="art pip" viewBox="0 0 80 96" width=size height=size * 6 / 5 role="img" aria-label="Pip, the AI intern: a mint-green bean with a leaf antenna and an intern badge">
            <path d="M40 18 C40 10 44 6 50 4" stroke=INK stroke-width="2.5" fill="none" />
            <path d="M50 4 C60 2 64 10 56 14 C52 16 48 10 50 4 Z" fill="#7cc89a" stroke=INK stroke-width="2" />
            <ellipse cx="40" cy="54" rx="28" ry="36" fill="#a8e6c9" stroke=INK stroke-width="2.5" />
            <circle cx="31" cy="38" r="3.5" fill=INK />
            <circle cx="49" cy="38" r="3.5" fill=INK />
            <circle cx="32.5" cy="36.5" r="1.2" fill="#fff" />
            <circle cx="50.5" cy="36.5" r="1.2" fill="#fff" />
            <path d=mouth stroke=INK stroke-width="2.5" fill="none" stroke-linecap="round" />
            <rect x="24" y="64" width="32" height="13" rx="2" fill="#fff" stroke=INK stroke-width="1.5" />
            <text x="40" y="74" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="bold" fill=INK>"INTERN"</text>
        </svg>
    }
}

/// Marisol: curly bun with a pencil, green cardigan, fern mug.
#[component]
pub fn Marisol(#[prop(default = 80)] size: u32, #[prop(default = false)] worried: bool) -> impl IntoView {
    let mouth = if worried { "M33 47 Q40 43 47 47" } else { "M33 45 Q40 51 47 45" };
    view! {
        <svg class="art" viewBox="0 0 80 96" width=size height=size * 6 / 5 role="img" aria-label="Marisol, the executive director: curly bun with a pencil, green cardigan and a fern mug">
            <circle cx="40" cy="12" r="9" fill="#5b3a29" stroke=INK stroke-width="2" />
            <circle cx="33" cy="9" r="4" fill="#5b3a29" />
            <circle cx="47" cy="9" r="4" fill="#5b3a29" />
            <line x1="30" y1="4" x2="52" y2="18" stroke="#e0b400" stroke-width="3" />
            <circle cx="40" cy="38" r="17" fill="#c68b62" stroke=INK stroke-width="2" />
            <path d="M23 34 C24 22 56 22 57 34" fill="#5b3a29" />
            <circle cx="34" cy="38" r="2.3" fill=INK />
            <circle cx="46" cy="38" r="2.3" fill=INK />
            <path d=mouth stroke=INK stroke-width="2" fill="none" stroke-linecap="round" />
            <path d="M14 94 C14 66 24 58 40 58 C56 58 66 66 66 94 Z" fill="#2d5a3d" stroke=INK stroke-width="2" />
            <path d="M40 58 L40 94" stroke="#1d3d29" stroke-width="2" />
            <rect x="52" y="70" width="14" height="16" rx="2" fill="#fff" stroke=INK stroke-width="1.5" />
            <path d="M59 84 L59 74 M59 80 L55 77 M59 78 L63 75" stroke="#2d5a3d" stroke-width="1.5" />
        </svg>
    }
}

/// Walt: sweater vest, round glasses, printouts.
#[component]
pub fn Walt(#[prop(default = 80)] size: u32) -> impl IntoView {
    view! {
        <svg class="art" viewBox="0 0 80 96" width=size height=size * 6 / 5 role="img" aria-label="Walt, the board chair: sweater vest, round glasses, holding printouts">
            <circle cx="40" cy="34" r="17" fill="#e8c4a0" stroke=INK stroke-width="2" />
            <path d="M24 28 C26 16 54 16 56 28" fill="#d9d9d9" stroke=INK stroke-width="1.5" />
            <circle cx="33" cy="35" r="5.5" fill="none" stroke=INK stroke-width="2" />
            <circle cx="47" cy="35" r="5.5" fill="none" stroke=INK stroke-width="2" />
            <line x1="38.5" y1="35" x2="41.5" y2="35" stroke=INK stroke-width="2" />
            <path d="M34 45 L46 45" stroke=INK stroke-width="2" stroke-linecap="round" />
            <path d="M14 94 C14 64 24 54 40 54 C56 54 66 64 66 94 Z" fill="#f3efe6" stroke=INK stroke-width="2" />
            <path d="M26 60 L40 76 L54 60 L56 94 L24 94 Z" fill="#9a6b3f" stroke=INK stroke-width="1.5" />
            <rect x="4" y="66" width="18" height="24" fill="#fff" stroke=INK stroke-width="1.5" transform="rotate(-8 13 78)" />
            <path d="M8 72 L18 71 M8 76 L18 75 M8 80 L16 79" stroke="#8a948e" stroke-width="1.2" transform="rotate(-8 13 78)" />
        </svg>
    }
}

/// Frond: a potted fern with a small face. Grows one leaf per catch and
/// droops a little per miss, but never dies.
#[component]
pub fn Frond(caught: Signal<usize>, missed: Signal<usize>, gold: Signal<bool>) -> impl IntoView {
    move || {
        let c = caught.get();
        let m = missed.get();
        let gold = gold.get();
        let droop = (m * 4).min(28) as f64;
        let pairs = c.min(36).div_ceil(2) as f64;
        let stem_top = 60.0 - pairs * 2.7 - 4.0;
        let leaves = (0..c.min(36))
            .map(|k| {
                let side = if k % 2 == 0 { -1.0 } else { 1.0 };
                let pair = (k / 2) as f64;
                let y = 60.0 - pair * 2.7 - if side > 0.0 { 1.3 } else { 0.0 };
                // Long leaflets at the bottom, short at the top: a fern shape.
                let len = (4.0 + (pairs - pair) * 0.6).min(13.0);
                let cx = 50.0 + side * len * 0.95;
                // Outer ends tilt up; misses tilt them down.
                let rot = -side * 32.0 + side * droop;
                view! {
                    <ellipse
                        cx=cx
                        cy=y
                        rx=len
                        ry="1.9"
                        fill="#3f7a52"
                        stroke=INK
                        stroke-width="0.8"
                        transform=format!("rotate({rot} {cx} {y})")
                    />
                }
            })
            .collect_view();
        let pot = if gold { "#e3b23c" } else { "#b86b45" };
        let mouth = if m > c { "M45 86 Q50 83 55 86" } else { "M45 85 Q50 89 55 85" };
        let label = format!(
            "Frond the fern, in a {} pot, with {c} leaves{}.",
            if gold { "gold" } else { "clay" },
            if m == 0 {
                String::new()
            } else {
                format!(", drooping a little from {m} missed problem{}", if m == 1 { "" } else { "s" })
            }
        );
        view! {
            <svg class="art frond" viewBox="0 0 100 110" width="110" height="121" role="img" aria-label=label>
                <g transform=format!("rotate({} 50 66)", droop / 3.0)>
                    <path d=format!("M50 68 C49 60 51 {} 50 {}", stem_top + 10.0, stem_top) stroke="#2d5a3d" stroke-width="2.5" fill="none" />
                    {leaves}
                    {(c == 0).then(|| view! { <ellipse cx="50" cy="60" rx="4" ry="6" fill="#3f7a52" stroke=INK stroke-width="0.8" /> })}
                </g>
                <path d="M30 70 L70 70 L64 106 L36 106 Z" fill=pot stroke=INK stroke-width="2" />
                <rect x="27" y="66" width="46" height="8" rx="2" fill=pot stroke=INK stroke-width="2" />
                <circle cx="44" cy="81" r="1.8" fill=INK />
                <circle cx="56" cy="81" r="1.8" fill=INK />
                <path d=mouth stroke=INK stroke-width="1.6" fill="none" stroke-linecap="round" />
            </svg>
        }
    }
}

/// Small fern used as the logo.
#[component]
pub fn Logo() -> impl IntoView {
    view! {
        <svg class="logo" viewBox="0 0 64 64" width="48" height="48" aria-hidden="true">
            <path d="M32 60 C31 44 33 26 30 6" stroke="#2d5a3d" stroke-width="2.5" fill="none" stroke-linecap="round" />
            <g fill="#3f7a52">
                <ellipse cx="24" cy="50" rx="8" ry="3" transform="rotate(-20 24 50)" />
                <ellipse cx="40" cy="47" rx="8" ry="3" transform="rotate(20 40 47)" />
                <ellipse cx="24" cy="39" rx="7" ry="2.8" transform="rotate(-24 24 39)" />
                <ellipse cx="39" cy="36" rx="7" ry="2.8" transform="rotate(24 39 36)" />
                <ellipse cx="25" cy="28" rx="6" ry="2.5" transform="rotate(-28 25 28)" />
                <ellipse cx="37" cy="25" rx="6" ry="2.5" transform="rotate(28 37 25)" />
                <ellipse cx="26" cy="18" rx="4.5" ry="2" transform="rotate(-32 26 18)" />
                <ellipse cx="35" cy="15" rx="4.5" ry="2" transform="rotate(32 35 15)" />
            </g>
        </svg>
    }
}

/// Comic panel 2 and 3: the day's work leaving the building.
#[component]
pub fn ComicProp(day: usize) -> impl IntoView {
    let paper = view! { <rect x="52" y="16" width="40" height="28" rx="2" fill="#fff" stroke=INK stroke-width="2" /> };
    let shape = match day {
        0 => view! { {paper}<path d="M52 16 L72 32 L92 16" fill="none" stroke=INK stroke-width="2" /> }.into_any(),
        1 => view! { {paper}<path d="M58 24 H86 M58 30 H86 M58 36 H78" stroke="#8a948e" stroke-width="2" /> }.into_any(),
        2 => view! { {paper}<path d="M52 25 H92 M52 35 H92 M65 16 V44 M79 16 V44" stroke=INK stroke-width="1.5" /> }.into_any(),
        3 => view! {
            {paper}
            <rect x="58" y="32" width="7" height="8" fill="#3f7a52" />
            <rect x="69" y="24" width="7" height="16" fill="#3f7a52" />
            <rect x="80" y="20" width="7" height="20" fill="#3f7a52" />
        }
        .into_any(),
        _ => view! {
            <path d="M54 14 H90 V46 L84 42 L78 46 L72 42 L66 46 L60 42 L54 46 Z" fill="#fff" stroke=INK stroke-width="2" />
            <path d="M60 22 H84 M60 29 H84 M60 36 H76" stroke="#8a948e" stroke-width="2" />
        }
        .into_any(),
    };
    view! {
        <svg class="art" viewBox="0 0 100 80" width="120" height="96" role="img" aria-label=Panel::Prop(day).alt()>
            <path d="M6 64 C30 60 40 40 60 30" stroke="#8a948e" stroke-width="2" stroke-dasharray="4 4" fill="none" />
            <g transform="rotate(-14 70 30)">{shape}</g>
            <path d="M84 52 L90 46 M88 58 L96 56" stroke="#c0392b" stroke-width="2" stroke-linecap="round" />
        </svg>
    }
}
