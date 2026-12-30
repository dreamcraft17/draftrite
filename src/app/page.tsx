import type { CSSProperties } from "react";
import Link from "next/link";
import { HomeBehavior, SiteCta, SiteFooter, SiteHeader } from "@/components/site/SiteShell";
import FaqItem from "@/components/site/FaqItem";
import PriceCard from "@/components/site/PriceCard";

const INCLUDED = [
  "AI help writing all five chapters",
  "Red Pen Fixer",
  "Research library and references",
  "Progress tracking and export",
];

const FAQS: [string, string][] = [
  ["Who is Draftrite for?", "Final-year university students working on a research project."],
  ["Does Draftrite write for me?", "Yes, it drafts with you. Tell the co-pilot what you want, read its version next to yours, and approve every edit before it enters your project. Your data, sources and final sign-off stay yours."],
  ["How do I pay?", "A single Project Pass of ₦7,500. Payment is a demonstration in this prototype."],
  ["Can I upload a photo of my supervisor’s corrections?", "Yes. Upload a photo or PDF, or paste the comments if your supervisor sent them as text. Red Pen Fixer applies them to your finished work. Reading photos is simulated here until the backend is connected."],
  ["Is my work private?", "Your project is visible only to you. See the Privacy Policy for details."],
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="lp-hero">
          <div className="w hero2">
            <div>
              <span className="kick"><i></i>For final-year students in Nigeria</span>
              <h1>Your final-year project, <span className="grad">guided step by step.</span></h1>
              <p className="lead">Choose your school and course, get a topic and proposal, draft each chapter to your department's handbook, and fix your supervisor's corrections with Red Pen Fixer. You review and approve everything.</p>
              <div className="row">
                <Link className="btn bv" href="/login">Get my topic</Link>
                <a className="btn bo" href="#showcase">See how it works</a>
              </div>
              <ul className="lp-pills">
                <li>326 universities</li>
                <li>95 departments</li>
                <li>You stay in control</li>
              </ul>
            </div>
            <div className="stage lp-stage" aria-label="Draftrite product preview">
              <div className="win">
                <div className="wb">
                  <i></i>
                  <i></i>
                  <i></i>
                  <span className="wt">draftrite / dashboard</span>
                </div>
                <div className="wbody">
                  <div className="wside">
                    <div className="on">
                      Dashboard
                    </div>
                    <div>
                      Project
                    </div>
                    <div>
                      Red Pen
                    </div>
                    <div>
                      AI writer
                    </div>
                    <div>
                      Library
                    </div>
                    <div>
                      Progress
                    </div>
                  </div>
                  <div className="wmain">
                    <div className="row sp">
                      <h4>Good morning, Egegieh</h4>
                      <span className="chip c-ok">On track</span>
                    </div>
                    <div className="ms">
                      <div>
                        <b>42%</b>
                        complete
                      </div>
                      <div>
                        <b>3</b>
                        corrections
                      </div>
                      <div>
                        <b>12 Jan</b>
                        Ch 3 due
                      </div>
                    </div>
                    <div className="mini2">
                      <div>
                        <p className="ml">Chapter progress</p>
                        <div className="cp">
                          <span>Ch 1</span>
                          <div className="bar ok">
                            <i style={{ width: "100%" }}></i>
                          </div>
                          <b>100%</b>
                        </div>
                        <div className="cp">
                          <span>Ch 2</span>
                          <div className="bar">
                            <i style={{ width: "72%" }}></i>
                          </div>
                          <b>72%</b>
                        </div>
                        <div className="cp">
                          <span>Ch 3</span>
                          <div className="bar">
                            <i style={{ width: "45%" }}></i>
                          </div>
                          <b>45%</b>
                        </div>
                        <div className="cp">
                          <span>Ch 4</span>
                          <div className="bar">
                            <i style={{ width: "10%" }}></i>
                          </div>
                          <b>10%</b>
                        </div>
                        <div className="cp">
                          <span>Ch 5</span>
                          <div className="bar">
                            <i style={{ width: "0%" }}></i>
                          </div>
                          <b>0%</b>
                        </div>
                      </div>
                      <div>
                        <p className="ml">Supervisor corrections</p>
                        <div className="tk">
                          <span>Justify sample size<small>Chapter 3</small></span>
                          <span className="chip">In progress</span>
                        </div>
                        <div className="tk">
                          <span>Update 2019 sources<small>Chapter 2</small></span>
                          <span className="chip c-w">Pending</span>
                        </div>
                      </div>
                    </div>
                    <p className="ml">Milestones</p>
                    <div className="mt3">
                      <span className="d"><i></i>Proposal</span>
                      <span className="d"><i></i>Chapter 1</span>
                      <span className="d now"><i></i>Chapter 3</span>
                      <span className="d"><i></i>Full draft</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="fl f1">
                <div className="hand">
                  Justify sample size!
                </div>
                <div className="tk" style={{ marginBottom: "0" }}>
                  <span>Task created<small>Chapter Three</small></span>
                  <span className="chip c-ok">New</span>
                </div>
              </div>
              <div className="fl f2">
                <div className="row">
                  <div className="ring" style={{ "--p": "42" } as CSSProperties} data-v="42%"></div>
                  <span className="sm"><b>Project</b><br />complete</span>
                </div>
              </div>
              <div className="fl f3">
                <b className="sm">AI writer</b>
                <p>Name the formula and show your working so your examiner can reproduce it.</p>
              </div>
            </div>
          </div>
        </section>
        <section className="lp-sec">
          <div className="w">
            <div className="lp-hd">
              <span className="lp-eye">How it works</span>
              <h2>From a blank page to a corrected project</h2>
              <p className="lead">Four steps. You stay in charge of every one.</p>
            </div>
            <ol className="lp-steps">
              <li><b>01</b><h3>Choose your school and course</h3><p>Pick them from the dropdown lists when you sign up.</p></li>
              <li><b>02</b><h3>Get your topic and proposal</h3><p>Generate topic ideas, choose one or type your own, then review your proposal.</p></li>
              <li><b>03</b><h3>Let the AI write with you</h3><p>Give it guidance. It drafts each chapter. You edit and approve.</p></li>
              <li><b>04</b><h3>Fix corrections with Red Pen</h3><p>Add your finished work and your supervisor’s comments. It applies them.</p></li>
            </ol>
          </div>
        </section>
        <section className="lp-sec alt">
          <div className="w">
            <div className="lp-hd">
              <span className="lp-eye">What you get</span>
              <h2>Everything between topic and submission</h2>
            </div>
            <div className="lp-bento">
              <article className="lp-f lp-w2">
                <span className="lp-ic"><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16 4l4 4L8 20H4v-4z"/></svg></span>
                <h3>AI Project Writer</h3>
                <p>The AI writes your proposal and all five chapters from your topic. Tell it what to focus on, read the draft, rewrite any section, and approve every part.</p>
              </article>
              <article className="lp-f">
                <span className="lp-ic"><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h6l2 2h10v11H3z"/></svg></span>
                <h3>Topic Generator</h3>
                <p>Pick your school, department and course from the lists and get topic ideas that fit your field.</p>
              </article>
              <article className="lp-f">
                <span className="lp-ic"><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/></svg></span>
                <h3>Research Library</h3>
                <p>Keep sources and references organised in one place.</p>
              </article>
              <article className="lp-f lp-w2 lp-dark">
                <span className="lp-ic"><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H8l-4 4z"/></svg></span>
                <h3>Red Pen Fixer</h3>
                <p>Give it your finished work and your supervisor’s comments, from a photo, a file or a pasted WhatsApp message. It applies the corrections and shows you what changed.</p>
              </article>
              <article className="lp-f">
                <span className="lp-ic"><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg></span>
                <h3>Progress Tracking</h3>
                <p>See each chapter’s progress and your deadlines at a glance.</p>
              </article>
              <article className="lp-f">
                <span className="lp-ic"><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg></span>
                <h3>Word Export</h3>
                <p>Prepare your final document when every chapter is ready.</p>
              </article>
            </div>
          </div>
        </section>
        <section className="dk" id="showcase">
          <div className="w">
            <h2>One place. Every part of your project.</h2>
            <p className="lead">Select a tool to see it in use. Screens below are demonstration data.</p>
            <div data-tabs="">
              <div className="tabs" role="tablist">
                <button role="tab" aria-selected="true" data-tab="s1">Red Pen Fixer</button>
                <button role="tab" aria-selected="false" data-tab="s2">Proposal</button>
                <button role="tab" aria-selected="false" data-tab="s3">AI writer</button>
                <button role="tab" aria-selected="false" data-tab="s4">Library</button>
                <button role="tab" aria-selected="false" data-tab="s5">Progress</button>
              </div>
              <div className="tp scr" id="s1">
                <div className="split">
                  <div className="paper">
                    <div className="hand">
                      Objectives do not match research questions.
                      <br />
                      Sample size not justified.
                      <br />
                      Update old sources.
                    </div>
                  </div>
                  <div className="arrow">
                    →
                  </div>
                  <div>
                    <div className="tk">
                      <span>Align objectives with questions<small>Chapter One</small></span>
                      <span className="chip c-w">Pending</span>
                    </div>
                    <div className="tk">
                      <span>Justify sample size<small>Chapter Three</small></span>
                      <span className="chip">In progress</span>
                    </div>
                    <div className="tk">
                      <span>Update sources older than 2019<small>Chapter Two</small></span>
                      <span className="chip c-ok">Completed</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="tp scr" id="s2" hidden>
                <h3>Effect of Mobile Banking on SME Cash Flow</h3>
                <div className="g3 mt">
                  <div className="card">
                    <h3>Chapter 1</h3>
                    <div className="bar mt">
                      <i style={{ width: "80%" }}></i>
                    </div>
                    <p className="sm">80% complete</p>
                  </div>
                  <div className="card">
                    <h3>Chapter 2</h3>
                    <div className="bar mt">
                      <i style={{ width: "55%" }}></i>
                    </div>
                    <p className="sm">55% complete</p>
                  </div>
                  <div className="card">
                    <h3>Chapter 3</h3>
                    <div className="bar mt">
                      <i style={{ width: "30%" }}></i>
                    </div>
                    <p className="sm">30% complete</p>
                  </div>
                </div>
              </div>
              <div className="tp scr" id="s3" hidden>
                <div className="g2">
                  <div>
                    <h3>2.3 Empirical review</h3>
                    <div className="sk" style={{ width: "90%" }}></div>
                    <div className="sk"></div>
                    <div className="sk" style={{ width: "70%" }}></div>
                  </div>
                  <div className="hand" style={{ fontFamily: "Figtree,sans-serif", fontStyle: "normal", color: "var(--t)", transform: "none" }}>
                    Tip: group studies by theme, then close with the gap your research fills.
                  </div>
                </div>
              </div>
              <div className="tp scr" id="s4" hidden>
                <div className="list">
                  <div>
                    <span>Davis (1989). Perceived usefulness<small>Journal article · Chapter Two</small></span>
                    <span className="chip">APA 7</span>
                  </div>
                  <div>
                    <span>Taro Yamane (1967). Statistics<small>Book · Chapter Three</small></span>
                    <span className="chip">APA 7</span>
                  </div>
                  <div>
                    <span>CBN (2023). Payments System Vision<small>Report · Chapter Two</small></span>
                    <span className="chip">APA 7</span>
                  </div>
                </div>
              </div>
              <div className="tp scr" id="s5" hidden>
                <div className="row" style={{ gap: "28px" }}>
                  <div className="ring" style={{ "--p": "42", width: "96px", height: "96px" } as CSSProperties} data-v="42%"></div>
                  <div style={{ flex: "1", minWidth: "200px" }}>
                    <h3>On track for 5 February</h3>
                    <div className="bar ok mt">
                      <i style={{ width: "42%" }}></i>
                    </div>
                    <p className="sm mt">3 pending corrections · Chapter Three due 12 Jan</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="lp-sec">
          <div className="w">
            <div className="lp-hd">
              <span className="lp-eye">Built on trust</span>
              <h2>The AI helps. The project stays yours.</h2>
            </div>
            <div className="lp-trust">
              <div>
                <h3>You guide it</h3>
                <p>Tell the AI what to focus on, how formal to be and how long to write.</p>
              </div>
              <div>
                <h3>You approve everything</h3>
                <p>Nothing enters your project until you have read and accepted it.</p>
              </div>
              <div>
                <h3>Your work is private</h3>
                <p>Your project is visible only to you. Read the Privacy Policy for details.</p>
              </div>
            </div>
          </div>
        </section>
        <section className="lp-sec alt">
          <div className="w lp-pair mid">
            <div>
              <h2>One project. One payment.</h2>
              <p className="lead">No subscription to remember. Pay once and use every tool until you submit.</p>
            </div>
            <PriceCard items={INCLUDED} />
          </div>
        </section>
        <section className="lp-sec">
          <div className="w faq-group faq-home">
            <div>
              <h2>Questions, answered.</h2>
            </div>
            <div>
              {FAQS.map(([q, a]) => <FaqItem key={q} q={q} a={a} />)}
            </div>
          </div>
        </section>
      </main>
      <SiteCta
        title="Ready to start your project?"
        text="Pick your school and course and get your topic in minutes."
        action="Get my topic"
      />
      <SiteFooter />
      <HomeBehavior />
    </>
  );
}
