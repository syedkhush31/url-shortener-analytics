import { useEffect } from "react";
import { FiBarChart2, FiEdit3, FiClock } from "react-icons/fi";
import ShortenForm from "../components/ShortenForm";
import { BRAND } from "../config/brand";

const FEATURES = [
  {
    icon: FiBarChart2,
    title: "Track every click",
    text: "See clicks over time, top referrers, devices, browsers and operating systems.",
  },
  {
    icon: FiEdit3,
    title: "Edit anytime",
    text: "Change the destination, rename a link or turn it off without changing the short URL.",
  },
  {
    icon: FiClock,
    title: "Set an expiry",
    text: "Links stop working on the date you choose and show a clear message instead.",
  },
];

function Landing() {
  useEffect(() => {
    document.title = `${BRAND} · Shorten a link`;
  }, []);

  return (
    <main className="landing">
      <section className="landing-hero">
        <h1>Shorten a link</h1>
        <p>
          Paste a long URL to get a short link you can share, track and manage.
        </p>

        <ShortenForm />
      </section>

      <section className="features">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div className="feature" key={title}>
            <Icon size={18} />
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

export default Landing;
