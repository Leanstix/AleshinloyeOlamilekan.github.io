import { profile, experience, proof } from "../data/portfolio";
import { selectedWork, webWork, toolkit } from "../data/selected-work";
import Drive from "../components/road/Drive";
import "./road.css";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

// The order of the drive. Ids match the places in components/road/places.js.
const stops = [
  { id: "start", sign: "Start" },
  { id: "about", sign: "About me" },
  ...selectedWork.map((project) => ({ id: project.kind, sign: project.title })),
  { id: "web", sign: "More websites" },
  { id: "experience", sign: "Experience" },
  { id: "contact", sign: "Contact", after: "Ibadan, straight ahead" },
];

function Out({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function Stop({ id, title, lead, children }) {
  return (
    <section className="rd-stop" id={id} aria-labelledby={`${id}-title`}>
      <div className="rd-sign" data-panel>
        <header>
          <h2 id={`${id}-title`}>{title}</h2>
          {lead && <p>{lead}</p>}
        </header>
        <div className="rd-plate">{children}</div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="rd">
      <a className="rd-skip" href="#about">Skip to content</a>
      <Drive stops={stops} base={base} />
      <header className="rd-top">
        <a href="#start">{profile.name}</a>
        <nav aria-label="Primary navigation">
          <a href={`#${selectedWork[0].kind}`}>Work</a>
          <a href="#experience">Experience</a>
          <a href={`${base}/resume/`}>Résumé</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main>
        <section className="rd-stop rd-start" id="start">
          <div className="rd-hello" data-panel>
            <h1>{profile.name}</h1>
            <p>Full stack engineer in Ibadan, Nigeria. {profile.headline}</p>
            <a className="rd-go" href="#about">Scroll to drive</a>
          </div>
        </section>

        <Stop id="about" title="Who’s driving" lead={profile.summary}>
          <dl>
            {toolkit.map((group) => (
              <div key={group.title}>
                <dt>{group.title}</dt>
                <dd>{group.items}</dd>
              </div>
            ))}
          </dl>
        </Stop>

        {selectedWork.map((project) => (
          <Stop key={project.kind} id={project.kind} title={project.title} lead={project.description}>
            {[
              { title: "What I built", body: project.contribution },
              ...(project.notes || []),
              { title: "The hard part", body: project.challenge },
            ].map((note) => (
              <div key={note.title}>
                <h3>{note.title}</h3>
                <p>{note.body}</p>
              </div>
            ))}
            <div>
              <h3>Made with</h3>
              <p>{project.stack.split(" · ").join(", ")}</p>
              {project.status && <p className="rd-status">{project.status}</p>}
            </div>
            {project.links && (
              <p className="rd-links">
                {project.links.map((link) => (
                  <Out key={link.href} href={link.href}>{link.label}</Out>
                ))}
              </p>
            )}
          </Stop>
        ))}

        <Stop id="web" title="More websites">
          {webWork.map((project) => (
            <div key={project.title}>
              <h3><Out href={project.preview.href}>{project.title}</Out></h3>
              <p>{project.description}</p>
            </div>
          ))}
        </Stop>

        <Stop id="experience" title="The road so far">
          {experience.map((job) => (
            <div key={job.company}>
              <h3>{job.title.split(" - ")[0]}</h3>
              <p className="rd-status">{job.company.split(" - ")[0]}, {job.period.replace(" - ", " to ")}</p>
              <p>{job.overview}</p>
            </div>
          ))}
          {proof.map((item) => (
            <div key={item.label}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </div>
          ))}
          <p className="rd-links"><a href={`${base}/resume/`}>Read the full résumé</a></p>
        </Stop>

        <section className="rd-stop rd-end" id="contact" aria-labelledby="contact-title">
          <div className="rd-sign" data-panel>
            <header>
              <h2 id="contact-title">You’ve arrived</h2>
              <p>
                Have a product to build, a system to improve, or an engineering role in mind? This is
                where to find me.
              </p>
              <a className="rd-mail" href={`mailto:${profile.email}`}>{profile.email}</a>
              <p className="rd-links">
                <Out href={profile.github}>GitHub</Out>
                <Out href={profile.linkedin}>LinkedIn</Out>
                <Out href={profile.twitter}>X</Out>
                <Out href={profile.instagram}>Instagram</Out>
                <a href="#start">Drive it again</a>
              </p>
            </header>
          </div>
        </section>
      </main>
    </div>
  );
}
