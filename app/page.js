import { profile, experience, proof } from "../data/portfolio";
import { selectedWork, webWork, toolkit } from "../data/selected-work";
import Cloth from "../components/Cloth";
import Contact from "../components/Contact";
import Strip from "../components/Strip";
import RemoteCode from "../components/machines/RemoteCode";
import Payments from "../components/machines/Payments";
import Canteen from "../components/machines/Canteen";
import Fees from "../components/machines/Fees";
import Gates from "../components/machines/Gates";
import Matrix from "../components/machines/Matrix";
import Outbreak from "../components/machines/Outbreak";
import "./adire.css";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const asset = (path) => `${base}/${path}`;

// Each project's playable model, keyed by the `kind` in data/selected-work.js.
const machines = {
  "remote-code": {
    Machine: RemoteCode,
    dare: "Cut the network, keep tapping commands, then reconnect. They still land in order.",
  },
  payments: {
    Machine: Payments,
    dare: "PayPal can send the same webhook more than once. Replay it, then switch the safeguard off and replay it again.",
  },
  allowance: {
    Machine: Fees,
    dare: "First, school fees. Give the school a bank account, pay a bill as the parent, and follow the money.",
    also: {
      Machine: Canteen,
      dare: "Then, the canteen. Set the rules as the parent, switch sides, and try to spend past them.",
    },
  },
  access: {
    Machine: Gates,
    dare: "Send each visitor to a gate. Then open the logbook as a different estate.",
  },
  testing: {
    Machine: Matrix,
    dare: "Every stamp is one permission. Break a few, then see if they get past the tests.",
  },
  health: {
    Machine: Outbreak,
    dare: "Contain the outbreak. Tap people to isolate them before it starts.",
  },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const bands = [[12, 13], [8, 2], [3, 15], [9, 14]];

function month(text, now) {
  if (text === "Present") return now;
  const [name, year] = text.split(" ");
  return Number(year) * 12 + MONTHS.indexOf(name);
}

function Out({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function Home() {
  const today = new Date();
  const now = today.getFullYear() * 12 + today.getMonth() + 1;
  const jobs = experience
    .map((job) => {
      const [from, to] = job.period.split(" - ");
      return { ...job, from: month(from, now), to: to === "Present" ? now : month(to, now) + 1 };
    })
    .sort((a, b) => a.from - b.from);
  const start = jobs[0].from;
  const span = now - start;
  const years = [];
  for (let y = Math.ceil(start / 12); y * 12 < now; y++) years.push(y);

  return (
    <div className="ad">
      <a className="ad-skip" href="#main">Skip to content</a>
      <header className="ad-nav">
        <a href="#home">{profile.name}</a>
        <nav aria-label="Primary navigation">
          <a href="#projects">Work</a>
          <a href="#experience">Experience</a>
          <a href={asset("resume/")}>Résumé</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main id="main">
        <Cloth portraitSrc={asset("portrait-cutout.webp")}>
          <p>
            <b>Full stack engineer in Ibadan, Nigeria.</b> {profile.headline}
          </p>
          <a className="ad-button" href="#projects">Play with my work</a>
        </Cloth>

        <section className="ad-about" id="about">
          <p className="ad-summary">{profile.summary}</p>
          <dl>
            {toolkit.map((group) => (
              <div key={group.title}>
                <dt>{group.title}</dt>
                <dd>{group.items}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="projects" aria-labelledby="projects-title">
          <div className="ad-dare">
            <h2 id="projects-title">Go on, break it</h2>
            <p>
              Six projects, each with a small working model of the hardest part. They run in your
              browser on made-up data, so you can’t hurt anything.
            </p>
          </div>
          {selectedWork.map((project) => {
            const { also, ...main } = machines[project.kind];
            return (
              <article className={`ad-project ad-${project.kind}`} key={project.title}>
                <header>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                </header>
                {[main, also].filter(Boolean).map(({ Machine, dare }) => (
                  <div className="ad-machine" key={dare}>
                    <p className="ad-instruction">{dare}</p>
                    <Machine />
                  </div>
                ))}
                <div className="ad-notes">
                  <div>
                    <h4>What I built</h4>
                    <p>{project.contribution}</p>
                  </div>
                  {project.notes?.map((note) => (
                    <div key={note.title}>
                      <h4>{note.title}</h4>
                      <p>{note.body}</p>
                    </div>
                  ))}
                  <div>
                    <h4>The hard part</h4>
                    <p>{project.challenge}</p>
                  </div>
                  <div>
                    <h4>Made with</h4>
                    <p>{project.stack.split(" · ").join(", ")}</p>
                    {project.status && <p className="ad-status">{project.status}</p>}
                    {project.links && (
                      <p className="ad-links">
                        {project.links.map((link) => (
                          <Out key={link.href} href={link.href}>{link.label}</Out>
                        ))}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <section className="ad-line" aria-labelledby="line-title">
          <h2 id="line-title">Hung out to dry</h2>
          <p>More websites I’ve worked on.</p>
          <ul>
            {webWork.map((project) => (
              <li key={project.title}>
                <Out href={project.preview.href}>
                  <span className="ad-sheet">
                    <img
                      src={asset(project.preview.src)}
                      alt={`${project.title} homepage`}
                      loading="lazy"
                      width="1363"
                      height="936"
                    />
                  </span>
                  <h3>{project.title}</h3>
                </Out>
                <p>{project.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="ad-experience" id="experience" aria-labelledby="experience-title">
          <h2 id="experience-title">Woven since 2021</h2>
          <div className="ad-loom" style={{ "--span": span }}>
            <div className="ad-years" aria-hidden="true">
              {years.map((y) => (
                <span key={y} style={{ "--at": y * 12 - start }}>{y}</span>
              ))}
            </div>
            {jobs.map((job, i) => (
              <article key={job.company} style={{ "--at": job.from - start, "--long": job.to - job.from }}>
                <div className="ad-band"><Strip motifs={bands[i % bands.length]} size={36} /></div>
                <div className="ad-job">
                  <h3>{job.title.split(" - ")[0]}</h3>
                  <p>{job.company.split(" - ")[0]}<br />{job.period.replace(" - ", " to ")}</p>
                  <p>{job.overview}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="ad-proof">
            {proof.map((item) => (
              <div key={item.label}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
            <a className="ad-button" href={asset("resume/")}>Read the full résumé</a>
          </div>
        </section>

        <section className="ad-contact" id="contact" aria-labelledby="contact-title">
          <h2 id="contact-title">Say hello, keep the cloth</h2>
          <p className="ad-contact-intro">
            Have a product to build, a system to improve, or an engineering role in mind? Write to me
            here or at <a href={`mailto:${profile.email}`}>{profile.email}</a>.
          </p>
          <Contact email={profile.email} />
        </section>
      </main>
      <footer className="ad-footer">
        <p>
          The patterns are drawn in code after àdìrẹ, the indigo resist-dyed cloth of the Yoruba.
          Headings are set in Danfo, after the lettering on Nigerian minibuses.
        </p>
        <nav aria-label="Social links">
          <Out href={profile.github}>GitHub</Out>
          <Out href={profile.linkedin}>LinkedIn</Out>
          <Out href={profile.twitter}>X</Out>
          <Out href={profile.instagram}>Instagram</Out>
        </nav>
        <p>© {today.getFullYear()} {profile.name}</p>
      </footer>
    </div>
  );
}
