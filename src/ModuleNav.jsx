import "./ModuleNav.css";

// Module navigation: the floating island from StarStage v1, centred above the page content.
// Its accessible name, "Module eveniment", is what the UI scripts in scripts/ look for.
export default function ModuleNav({ tabs, active, onSelect }) {
  const select = (i, button) => {
    onSelect(i);
    // When the island scrolls sideways on a narrow screen, bring the chosen module fully into view.
    button.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return (
    <div className="module-nav-wrap">
      <nav className="module-nav" aria-label="Module eveniment">
        <ul>
          {tabs.map(({ id, label, icon: Icon }, i) => (
            <li key={id}>
              <button type="button" aria-label={label} title={label} aria-current={active === i ? "page" : undefined} onClick={(e) => select(i, e.currentTarget)}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
