function PageIntroduction({ title, description, children }) {
  return (
    <div className="intro-card">
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}

export default PageIntroduction;
