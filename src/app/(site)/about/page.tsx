import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About | Draftrite",
  description:
    "Draftrite asks for your faculty guidelines and supervisor notes so final-year guidance can follow your department.",
};

const QUESTIONS = [
  {
    n: "01",
    q: "Do you have your university or departmental project guidelines, handbook or approved chapter structure?",
    a: "If yes, upload them directly in the chat. If you do not have them, you can continue.",
  },
  {
    n: "02",
    q: "Have you received any supervisor corrections or instructions?",
    a: "If yes, upload the feedback or corrected document. If not, you can continue.",
  },
];

const STEPS = [
  ["Ask in the project chat", "After you pick your school, department and course, Draftrite asks for the handbook, then for any supervisor corrections."],
  ["Read what you upload", "It extracts chapter structure, formatting, citation rules and correction tasks from the files or pasted text you approve."],
  ["Keep the originals private", "The files stay linked to your university, department and project. Other students do not see the original document."],
  ["Share only with consent", "If you opt in, an anonymised copy of the notes you approved can join the shared knowledge for your school and department. You can withdraw."],
];

const WITHOUT = [
  "A topic that ignores faculty rules",
  "Chapter order guessed from a template",
  "Supervisor comments retyped by hand",
  "Each student’s notes stay with that student",
];

const WITH = [
  "Topics that follow your department",
  "Structure taken from your handbook",
  "Corrections extracted from the marked pages",
  "Optional anonymised notes for the same school and department",
];

export default function Page() {
  return (
    <>
      <section className="lp-hero">
        <div className="w hero2">
          <div>
            <span className="kick"><i></i>Company</span>
            <h1>We start with the documents your department already uses.</h1>
            <p className="lead">
              Draftrite is a guided project co-pilot for final-year students in Nigeria.
              When you create a project, it asks for your handbook and any supervisor
              corrections, then drafts with the notes you approve. If you do not have
              the files, you can continue.
            </p>
            <div className="row">
              <Link className="btn bv" href="/login">Get my topic</Link>
              <Link className="btn bo" href="/contact">Write to us</Link>
            </div>
            <ul className="lp-pills">
              <li>Upload in the chat</li>
              <li>Skip if you have none</li>
              <li>Share only with consent</li>
            </ul>
          </div>

          <div className="win" style={{ width: "100%" }}>
            <div className="wb"><i></i><i></i><i></i><span className="wt">draftrite / project setup</span></div>
            <div className="wmain">
              <p className="ml">Asked when you start a project</p>
              {QUESTIONS.map((item) => (
                <div className="tk" key={item.n} style={{ flexDirection: "column", alignItems: "flex-start" }}>
                  <span>
                    {item.q}
                    <small>{item.a}</small>
                  </span>
                  <span className="chip">Optional</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec">
        <div className="w">
          <div className="lp-hd">
            <span className="lp-eye">Why we ask</span>
            <h2>A generic AI does not know your faculty rules.</h2>
            <p className="lead">
              Final-year projects fail in ordinary ways: the topic ignores the department,
              the chapter order is wrong, and the supervisor returns pages covered in red
              pen. Those rules already live in the handbook and in the corrections you
              received. Draftrite asks for them instead of guessing.
            </p>
          </div>
          <div className="cmp">
            <div>
              <h3>Without the documents</h3>
              <ul>
                {WITHOUT.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <h3>With notes you approve</h3>
              <ul>
                {WITH.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec alt">
        <div className="w">
          <div className="lp-hd">
            <span className="lp-eye">How collection works</span>
            <h2>Upload, approve, or skip. The project still starts.</h2>
            <p className="lead">
              The goal is an academic co-pilot that gets more useful from real student
              work: your faculty notes for your project first, and, only with consent,
              anonymised notes that later students in the same department can use.
            </p>
          </div>
          <ol className="lp-steps">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
          <div className="row mt2">
            <Link className="btn bv" href="/login">Get my topic</Link>
            <Link className="btn bo" href="/privacy">Read the Privacy Policy</Link>
          </div>
        </div>
      </section>
    </>
  );
}
