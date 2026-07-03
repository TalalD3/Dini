// Retrieval eval harness: for each question we know the correct source. We check
// whether retrieval surfaces it (hit@k), and print a hit-rate. Run this after any
// change to retrieval/embeddings to catch regressions and measure improvements.
//
// Usage:  node scripts/eval-retrieval.mjs   (dev server must be running on :3000)

const BASE = process.env.EVAL_BASE ?? "http://127.0.0.1:3000";

// expect = substrings; a hit means ANY expected substring appears in the
// retrieved source references.
const CASES = [
  // Quran — reliable exact references
  ["آية الكرسي", ["2:255"]],
  ["اقرأ آية مع العسر يسرا", ["94:5", "94:6"]],
  ["آية لا تقنطوا من رحمة الله", ["39:53"]],
  ["قل هو الله أحد", ["112:1"]],
  ["الذين آمنوا وتطمئن قلوبهم بذكر الله", ["13:28"]],
  ["بر الوالدين ولا تقل لهما أف", ["17:23"]],
  ["وما خلقت الجن والإنس إلا ليعبدون", ["51:56"]],
  ["الله نور السماوات والأرض", ["24:35"]],
  ["كتب عليكم الصيام كما كتب على الذين من قبلكم", ["2:183"]],
  ["واستعينوا بالصبر والصلاة", ["2:45", "2:153"]],
  ["إن الله مع الصابرين", ["2:153", "2:249", "8:46", "8:66"]],
  ["verse about God not burdening a soul beyond its capacity", ["2:286"]],
  ["the verse of light", ["24:35"]],
  ["a verse that says every soul shall taste death", ["3:185", "21:35", "29:57"]],
  ["what does surah al-fatihah say about the day of judgement", ["1:4", "1:3"]],
  // Hadith — match by collection (numbers vary across datasets)
  ["إنما الأعمال بالنيات", ["Bukhari 1", "Bukhari"]],
  ["لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه", ["Bukhari 13", "Bukhari", "Muslim"]],
  ["hadith that smiling in your brother's face is charity", ["Tirmidhi"]],
  ["the strong believer is better than the weak believer", ["Muslim"]],
  ["من سلك طريقا يلتمس فيه علما", ["Muslim", "Abi Dawud", "Tirmidhi"]],
];

let hits = 0;
const misses = [];

for (const [q, expect] of CASES) {
  try {
    const r = await fetch(`${BASE}/api/retrieve?q=${encodeURIComponent(q)}`);
    const j = await r.json();
    const refs = (j.sources ?? []).join(" | ");
    const hit = expect.some((e) => refs.includes(e));
    if (hit) hits += 1;
    else misses.push({ q, expect, got: (j.sources ?? []).slice(0, 4) });
    console.log(`${hit ? "✅" : "❌"} [${j.mode}] ${q}`);
    if (!hit) console.log(`     expected ${JSON.stringify(expect)} | got ${JSON.stringify((j.sources ?? []).slice(0, 4))}`);
  } catch (e) {
    misses.push({ q, expect, got: `ERROR ${e.message}` });
    console.log(`❌ ERROR ${q}: ${e.message}`);
  }
}

console.log(`\nHIT RATE: ${hits}/${CASES.length} = ${Math.round((hits / CASES.length) * 100)}%`);
