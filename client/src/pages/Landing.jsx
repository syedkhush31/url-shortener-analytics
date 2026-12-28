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
    document.title = `${BRAND}: shorten a link`;
  }, []);

  return (
    <main className="landing">
      <section className="landing-hero">
        <h1>
          Long link in,
          <br />
          short link out.
        </h1>
        <p>
          Paste any address and get one you can share. You can see every click,
          change where it goes, or switch it off.
        </p>

        <ShortenForm />

        <div className="route" aria-hidden="true">
          <svg viewBox="0 0 800 150" preserveAspectRatio="none">
            <path
              className="route-line"
              vectorEffect="non-scaling-stroke"
              d="M-20 40 H150 C230 40 230 125 310 125 S380 25 460 25 S530 110 600 110 S690 75 820 75"
            />
          </svg>
          <span className="route-stop">/summer-sale</span>
        </div>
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
