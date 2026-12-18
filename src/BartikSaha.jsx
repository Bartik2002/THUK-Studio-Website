import React, { useEffect } from 'react'
import { ArrowDown, ArrowUpRight, BookOpen, Clapperboard, Workflow } from 'lucide-react'
import './lab.css'

const title = 'Bartik Saha | Founder & AI Researcher at THUK Studio'

const experiments = [
  {
    title: 'Learning tools',
    icon: BookOpen,
    description: 'Exploring how AI can turn dense material into plain-language explanations and practice questions that help students work through a topic at their own pace.',
  },
  {
    title: 'Creative workflows',
    icon: Clapperboard,
    description: 'Testing how language models can help creators move from an idea to research, a script and a shot list, with room to revise at each step.',
  },
  {
    title: 'Business automation',
    icon: Workflow,
    description: 'Prototyping ways for small teams to organize incoming information, reduce data entry and review the results before acting on them.',
  },
]

export default function BartikSaha() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title
    return () => {
      document.title = previousTitle === title ? 'THUK.STUDIO — Building next-gen brands' : previousTitle
    }
  }, [])

  return (
    <main className="lab-page">
      <section className="lab-hero lab-shell" aria-labelledby="lab-name">
        <div className="lab-hero-content">
          <p className="lab-kicker">THUK Studio AI Lab</p>
          <h1 id="lab-name">Bartik <span>Saha</span></h1>
          <p className="lab-role">Founder &amp; research lead</p>
          <p className="lab-intro">We’re an independent AI lab in Kolkata building practical tools that make everyday problems easier to solve.</p>
          <a className="lab-button" href="#experiments">Explore the experiments <ArrowDown size={18} aria-hidden="true" /></a>
        </div>
        <div className="lab-hero-art">
          <img
            src="/lab/bartik-saha.jpg"
            width="1394"
            height="1440"
            alt="Bartik Saha speaking into a microphone at Startup Carnival"
            fetchPriority="high"
          />
        </div>
      </section>

      <dl className="lab-metrics lab-shell" aria-label="THUK Studio AI Lab projects">
        <div><dt>Projects worked on</dt><dd>30+</dd></div>
        <div><dt>Live projects</dt><dd>5+</dd></div>
        <div><dt>Project focus</dt><dd>Education &amp; commerce</dd></div>
      </dl>

      <section className="lab-about" aria-labelledby="lab-about-heading">
        <div className="lab-shell lab-split">
          <div>
            <p className="lab-kicker">About Bartik</p>
            <h2 id="lab-about-heading">From question<br />to prototype.</h2>
          </div>
          <div className="lab-about-copy">
            <p>I’m Bartik Saha, the founder of THUK Studio and a researcher in its AI lab. I work on educational and commercial projects, from tools that help someone learn a difficult concept to software that takes repetitive work off a small team’s plate.</p>
            <p>I start with a task people already do, build a small prototype, and use their feedback to see what makes the task easier. I’m especially interested in how AI can handle the tedious steps while giving people a clear way to review and change the result.</p>
          </div>
        </div>
      </section>

      <section className="lab-experiments lab-shell" id="experiments" aria-labelledby="lab-experiments-heading">
        <h2 id="lab-experiments-heading">AI experiments</h2>
        <div className="lab-experiment-grid">
          {experiments.map(({ title, icon: Icon, description }) => (
            <article className="lab-experiment" key={title}>
              <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lab-projects lab-shell lab-split" aria-labelledby="lab-projects-heading">
        <h2 id="lab-projects-heading">Selected<br />projects.</h2>
        <div className="lab-project-list">
          <a href="/crt.os" className="lab-project">
            <div>
              <h3>CRT.OS</h3>
              <p>An AI workspace for creators that brings research, scripts and shot lists into one place.</p>
            </div>
            <ArrowUpRight aria-hidden="true" />
          </a>
          <a href="https://goodscene.vercel.app/creators" className="lab-project">
            <div>
              <h3>GoodScene</h3>
              <p>A platform where creators can apply to host group trips with their communities.</p>
            </div>
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </section>
    </main>
  )
}
