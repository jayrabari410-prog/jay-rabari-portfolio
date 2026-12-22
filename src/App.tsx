import CLanguage from "./components/CLanguage";
import Closing from "./components/Closing";
import Editing from "./components/Editing";
import Education from "./components/Education";
import Header from "./components/Header";
import Hero from "./components/Hero";
import PowerSystems from "./components/PowerSystems";
import Resume from "./components/Resume";

export default function App() {
  return (
    <>
      <div className="overflow-x-clip print:hidden">
        <a
          href="#education"
          className="fixed top-2 left-2 z-60 -translate-y-20 rounded-full bg-ink px-5 py-2.5 font-semibold text-panel focus:translate-y-0"
        >
          Skip to content
        </a>
        <Header />
        <main>
          <Hero />
          <Education />
          <Editing />
          <CLanguage />
          <PowerSystems />
        </main>
        <Closing />
      </div>
      <Resume />
    </>
  );
}
