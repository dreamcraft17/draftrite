import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Features | Draftrite",
  description:
    "During project creation, Draftrite asks for faculty guidelines and supervisor corrections, then uses the notes you approve.",
};

const QUESTIONS = [
  {
    n: "01",
    q: "Do you have your university or departmental project guidelines, handbook or approved chapter structure?",
    a: "If yes, upload them directly in the chat.",
  },
  {
    n: "02",
    q: "Have you received any supervisor corrections or instructions?",
    a: "If yes, upload the feedback or corrected document.",
  },
];

const STORE = [
  ["Analyse the upload", "Draftrite reads the handbook, chapter structure, or supervisor feedback and extracts the academic details that matter for your project."],
  ["Keep it with your project", "The approved notes are stored securely and linked to your university, department and project."],
  ["Continue if you have nothing to upload", "If you do not have the guidelines or corrections yet, you can still start the project."],
];

const BENEFITS = [
  ["More accurate guidance", "Topic ideas and chapter drafts can follow the rules in your own faculty documents, not a generic template."],
  ["Department requirements", "Chapter order, formatting and citation notes from your handbook stay attached to the project."],
  ["Supervisor corrections", "Feedback you upload becomes instructions the co-pilot can use when it helps you fix the work."],
  ["A growing knowledge base", "Approved, anonymised notes, shared only with consent, help later students in the same school and department."],
];

export default function Page() {
  return (
    <>
      <section className="lp-hero">
        <div className="w hero2">
          <div>
            <span className="kick"><i></i>Product</span>
            <h1>Academic Knowledge Collection</h1>
            <p className="lead">
              When you create a project, Draftrite asks for the academic documents you
              already have. Upload them in the chat, or continue without them. The goal
              is an academic AI that improves through real student work.
            </p>
            <div className="row">
              <Link className="btn bv" href="/login">Get my topic</Link>
              <Link className="btn bo" href="/how-it-works">See how it works</Link>
            </div>
            <ul className="lp-pills">
              <li>Asked during project creation</li>
              <li>Upload is optional</li>
              <li>Original files stay private</li>
            </ul>
          </div>

          <div className="win" style={{ width: "100%" }}>
            <div className="wb"><i></i><i></i><i></i><span className="wt">draftrite / project setup</span></div>
            <div className="wmain">
              <p className="ml">Two questions in the chat</p>
              {QUESTIONS.map((item) => (
                <div className="tk" key={item.n} style={{ flexDirection: "column", alignItems: "flex-start" }}>
                  <span>
                    {item.q}
                    <small>{item.a}</small>
                  </span>
                  <span className="chip">{item.n}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec" id="ask">
        <div className="w">
          <div className="lp-hd">
            <span className="lp-eye">Ask in the chat</span>
            <h2>Two questions, asked while the project is being created.</h2>
            <p className="lead">
              Draftrite does not wait for you to hunt through settings. During project
              creation it asks for the handbook first, then for any supervisor corrections.
            </p>
          </div>
          <ol className="lp-steps">
            {QUESTIONS.map((item) => (
              <li key={item.n}>
                <b>{item.n}</b>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-sec alt" id="store">
        <div className="w">
          <div className="lp-hd">
            <span className="lp-eye">Read and store</span>
            <h2>Extract the useful notes. Keep the originals private.</h2>
          </div>
          <ol className="lp-steps">
            {STORE.map(([t, d], i) => (
              <li key={t}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-sec" id="share">
        <div className="w">
          <div className="lp-hd">
            <span className="lp-eye">Shared knowledge</span>
            <h2>Only approved, anonymised notes, and only with consent.</h2>
            <p className="lead">
              After you approve an extract, Draftrite can ask whether an anonymised copy
              may join the shared academic knowledge for your school and department. Your
              name, contact details and the original file stay out. Sharing is optional.
              You can keep everything private and still use Draftrite.
            </p>
          </div>
          <div className="lp-trust">
            <div>
              <h3>You approve the extract</h3>
              <p>Only notes you accept can be used for your drafts or considered for sharing.</p>
            </div>
            <div>
              <h3>Original files stay private</h3>
              <p>Uploads stay linked to your university, department and project.</p>
            </div>
            <div>
              <h3>Consent can be withdrawn</h3>
              <p>Shared academic notes need your approval and your consent.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec alt" id="benefits">
        <div className="w">
          <div className="lp-hd">
            <span className="lp-eye">What this improves</span>
            <h2>Guidance that follows your department, and a record that can grow.</h2>
          </div>
          <div className="lp-bento">
            {BENEFITS.map(([t, d], i) => (
              <article className={`lp-f${i === 0 || i === 3 ? " lp-w2" : ""}${i === 3 ? " lp-dark" : ""}`} key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
          <div className="row mt2">
            <Link className="btn bv" href="/login">Get my topic</Link>
            <Link className="btn bo" href="/about">Read about Draftrite</Link>
          </div>
        </div>
      </section>
    </>
  );
}
