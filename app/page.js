import { profile, experience, proof } from "../data/portfolio";
import { selectedWork, webWork, toolkit } from "../data/selected-work";
import Line from "../components/line/Line";
import "./line.css";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

// What the line turns into for each project, and the colour it does it on.
const scenes = {
  "remote-code": ["laptop", "lime"],
  payments: ["stall", "pink"],
  allowance: ["school", "yellow"],
  access: ["gate", "mint"],
  testing: ["checks", "lilac"],
  health: ["heart", "coral"],
};

function Out({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function Project({ project }) {
  const [shape, colour] = scenes[project.kind];
  return (
    <section className={`ln-block ln-pair ln-${colour}`} id={project.kind} aria-labelledby={`${project.kind}-title`} data-block>
      <div className="ln-art" data-line={shape} aria-hidden="true" />
      <div className="ln-words">
        <h2 id={`${project.kind}-title`}>{project.title}</h2>
        <p className="ln-lead">{project.description}</p>
        {[
          { title: "What I built", body: project.contribution },
          ...(project.notes || []),
          { title: "The hard part", body: project.challenge },
          { title: "Made with", body: project.stack.split(" · ").join(", ") },
        ].map((note) => (
          <div className="ln-note" key={note.title}>
            <h3>{note.title}</h3>
            <p>{note.body}</p>
          </div>
        ))}
        {project.status && <p className="ln-status">{project.status}</p>}
        {project.links && (
          <p className="ln-links">
            {project.links.map((link) => (
              <Out key={link.href} href={link.href}>{link.label}</Out>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="ln">
      <a className="ln-skip" href="#about">Skip to content</a>
      <main>
        <section className="ln-block ln-start ln-coral" id="start" data-block>
          <nav aria-label="Primary navigation">
            <a href="#work">Work</a>
            <a href="#experience">Experience</a>
            <a href={`${base}/resume/`}>Résumé</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="ln-name" data-line="name" aria-hidden="true" />
          <div className="ln-hello">
            <h1>{profile.name}</h1>
            <p>Full stack engineer in Ibadan, Nigeria. I take products from the first screen to the last database row. Follow the line.</p>
          </div>
        </section>

        <section className="ln-block ln-pair ln-sky" id="about" aria-labelledby="about-title" data-block>
          <div className="ln-art ln-face" data-line="halo">
            <div><img src={`${base}/portrait-cutout.webp`} alt={`Portrait of ${profile.name}`} /></div>
          </div>
          <div className="ln-words">
            <h2 id="about-title">Front to back</h2>
            <p className="ln-lead">{profile.summary}</p>
            {toolkit.map((group) => (
              <div className="ln-note" key={group.title}>
                <h3>{group.title}</h3>
                <p>{group.items}</p>
              </div>
            ))}
          </div>
        </section>

        <div id="work">
          {selectedWork.map((project) => (
            <Project key={project.kind} project={project} />
          ))}
        </div>

        <section className="ln-block ln-web ln-white" id="web" aria-labelledby="web-title" data-block>
          <h2 id="web-title">More websites</h2>
          {webWork.map((project) => (
            <article key={project.title}>
              <div className="ln-shot" data-line="frame">
                <img src={project.preview.src.startsWith("http") ? project.preview.src : `${base}/${project.preview.src.replace(/^\//, "")}`} alt="" loading="lazy" />
              </div>
              <div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <p className="ln-links"><Out href={project.preview.href}>Visit website</Out></p>
              </div>
            </article>
          ))}
        </section>

        <section className="ln-block ln-jobs ln-sky" id="experience" aria-labelledby="experience-title" data-block>
          <h2 id="experience-title">So far</h2>
          <ol>
            {experience.map((job) => (
              <li key={job.company}>
                <div data-line="knot" aria-hidden="true" />
                <h3>{job.title.split(" - ")[0]}</h3>
                <p className="ln-status">{job.company.split(" - ")[0]}, {job.period.replace(" - ", " to ")}</p>
                <p>{job.overview}</p>
              </li>
            ))}
          </ol>
          <div className="ln-proof">
            {proof.map((item) => (
              <div key={item.label}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
            <p className="ln-links"><a href={`${base}/resume/`}>Read the full résumé</a></p>
          </div>
        </section>

        <section className="ln-block ln-end ln-lime" id="contact" aria-labelledby="contact-title" data-block>
          <div className="ln-pair">
            <div className="ln-art" data-line="envelope" aria-hidden="true" />
            <div className="ln-words">
              <h2 id="contact-title">Drop me a line</h2>
              <p className="ln-lead">Have a product to build, a system to improve, or an engineering role in mind?</p>
              <a className="ln-mail" href={`mailto:${profile.email}`}>{profile.email}</a>
              <p className="ln-links">
                <Out href={profile.github}>GitHub</Out>
                <Out href={profile.linkedin}>LinkedIn</Out>
                <Out href={profile.twitter}>X</Out>
                <Out href={profile.instagram}>Instagram</Out>
              </p>
            </div>
          </div>
          <div className="ln-pad" data-line="pad" />
          <p className="ln-turn">Your turn. Take the dot and carry on.</p>
        </section>
      </main>
      <Line />
    </div>
  );
}
