import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import bundled from '../../backend/resources/data/portfolio.json';
import { loadPortfolio } from './portfolio.js';
import './styles.css';

const navigation = [
  ['work', 'Work'],
  ['experience', 'Experience'],
  ['contact', 'Contact'],
];

const projectBanners = {
  emerion: { color: '#172e4a', category: 'Emergency identity' },
  'kernel-campus': { color: '#243b34', category: 'Education platform' },
  evcs: { color: '#382f53', category: 'EV charging', logoOnDark: true },
  'flying-high': { color: '#173e51', category: 'Logistics & tracking' },
  profunded: { color: '#4a3244', category: 'Crowdfunding' },
  jknf: { color: '#26364b', category: 'Maritime management', title: 'JKNF Maritime' },
};

const scoreSteps = Array.from({ length: 10 }, (_, index) => index + 1);
const markerUrl = `${import.meta.env.BASE_URL}timeline-marker.svg`;

function ExternalLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function ProjectCarousel({ projects }) {
  const [selected, setSelected] = useState(0);
  const index = selected % projects.length;
  const project = projects[index];
  const banner = Object.hasOwn(projectBanners, project.slug) ? projectBanners[project.slug] : null;

  function move(step) {
    setSelected((current) => (current % projects.length + step + projects.length) % projects.length);
  }

  return (
    <div className="carousel" role="group" aria-roledescription="carousel" aria-label="Projects">
      <article
        id="project-slide"
        className="slide"
        aria-roledescription="slide"
        aria-label={`${project.name}, ${index + 1} of ${projects.length}`}
      >
        <div
          className={banner ? 'banner banner-with-art' : 'banner'}
          style={{ '--banner-color': banner?.color }}
        >
          <div className="banner-copy">
            {banner && <p className="banner-category">{banner.category}</p>}
            <h3>{banner?.title ?? project.name}</h3>
            <p>{project.summary}</p>
          </div>
          {banner && (
            <div className="banner-media">
              <img
                className="banner-art"
                src={`${import.meta.env.BASE_URL}projects/${project.slug}.png`}
                alt=""
                width="392"
                height="194"
                decoding="async"
              />
              <span className={banner.logoOnDark ? 'banner-logo banner-logo-dark' : 'banner-logo'}>
                <img src={`${import.meta.env.BASE_URL}project-logos/${project.slug}.png`} alt="" />
              </span>
            </div>
          )}
        </div>

        <div className="project-info">
          {project.contribution && <p>{project.contribution}</p>}
          {project.stack.length > 0 && <p className="project-stack">{project.stack.join(' · ')}</p>}
          {project.links.length > 0 && (
            <ul className="links" aria-label="Project links">
              {project.links.map((link) => (
                <li key={link.url}><ExternalLink href={link.url}>{link.label}</ExternalLink></li>
              ))}
            </ul>
          )}
        </div>
      </article>

      {projects.length > 1 && (
        <div className="carousel-controls">
          <p className="slide-count" role="status">
            <span className="sr-only">{project.name}, project </span>{index + 1} of {projects.length}
          </p>
          <div className="controls">
            <button type="button" aria-controls="project-slide" aria-label="Previous project" onClick={() => move(-1)}>Previous</button>
            <button type="button" aria-controls="project-slide" aria-label="Next project" onClick={() => move(1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Timeline({ experience }) {
  return (
    <ol className="timeline" role="list">
      {experience.map((item) => (
        <li key={item.company}>
          <img className="timeline-marker" src={markerUrl} alt="" width="11" height="11" />
          <h3>{item.company}</h3>
          <p className="role">{[item.role, item.via, item.dates].filter(Boolean).join(' · ')}</p>
          <p>{item.description}</p>
        </li>
      ))}
    </ol>
  );
}

function SkillChart({ ratings }) {
  const hasRatings = ratings.some(({ score }) => score !== null);

  return (
    <figure className="skill-chart">
      <figcaption>Self-assessment · 1–10{hasRatings ? '' : ' · awaiting ratings'}</figcaption>
      <div className="skill-axis" aria-hidden="true">
        {scoreSteps.map((step) => <span key={step}>{step}</span>)}
      </div>
      <ul className="skill-rows" role="list">
        {ratings.map(({ name, score }) => (
          <li key={name}>
            <div className="skill-label">
              <span>{name}</span>
              {score === null ? <span className="sr-only">Unrated</span> : <span>{score}/10</span>}
            </div>
            <div className="skill-track" aria-hidden="true">
              {scoreSteps.map((step) => (
                <span className={score !== null && score >= step ? 'is-rated' : undefined} key={step} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function App() {
  const [data, setData] = useState(bundled);
  const [copyStatus, setCopyStatus] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    loadPortfolio({
      baseUrl: import.meta.env.VITE_API_BASE_URL,
      bundled,
      signal: controller.signal,
    }).then((result) => {
      if (!controller.signal.aborted) setData(result);
    });

    return () => controller.abort();
  }, []);

  const { profile, projects, experience, education, recognition } = data;

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyStatus('Email copied.');
    } catch {
      setCopyStatus('Copy is unavailable. Use the email link instead.');
    }
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>

      <header className="container header">
        <a href="#top" className="brand" aria-label={`${profile.name}, home`}>EM</a>
        <nav aria-label="Main navigation">
          {navigation.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </header>

      <main id="main">
        <section id="top" className="container hero" aria-labelledby="hero-title">
          <h1 id="hero-title">{profile.name}</h1>
          <p className="hero-role">{profile.title} · {profile.location}</p>
          <p className="hero-intro">{profile.intro}</p>
        </section>

        <section id="work" className="container section with-divider" aria-labelledby="work-title">
          <h2 id="work-title">Selected work</h2>
          <ProjectCarousel projects={projects} />
        </section>

        <section id="experience" className="container section with-divider" aria-labelledby="experience-title">
          <h2 id="experience-title">Experience</h2>
          <Timeline experience={experience} />
        </section>

        <section id="expertise" className="container section" aria-labelledby="expertise-title">
          <h2 id="expertise-title">Technical expertise</h2>
          <SkillChart ratings={data.skillRatings ?? bundled.skillRatings} />
        </section>

        <section className="container education" aria-labelledby="education-title">
          <h2 id="education-title">Education &amp; recognition</h2>
          <p>{education.degree} · {education.focus}<br />{education.school} · {education.dates}</p>
          <ul className="recognition" role="list">
            {recognition.map((item) => (
              <li key={item.year}>{item.year} · {item.title} · {item.description}</li>
            ))}
          </ul>
        </section>

        <section id="contact" className="contact" aria-labelledby="contact-title">
          <div className="container">
            <h2 id="contact-title">Contact</h2>
            <ul className="links" aria-label="Contact options">
              <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
              <li><ExternalLink href={profile.linkedin}>LinkedIn</ExternalLink></li>
              <li><button className="text-button" type="button" onClick={copyEmail}>Copy email</button></li>
              {profile.resumeUrl && <li><ExternalLink href={profile.resumeUrl}>Download résumé</ExternalLink></li>}
            </ul>
            <p role="status" className="copy-status">{copyStatus}</p>
          </div>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

