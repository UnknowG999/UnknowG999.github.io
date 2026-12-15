export function SectionHead({
  index,
  title,
  note,
  id,
}: {
  index: string;
  title: string;
  note?: string;
  id?: string;
}) {
  return (
    <div className="sec-head">
      <span className="sec-index" aria-hidden="true">
        {index}
      </span>
      <h2 id={id}>{title}</h2>
      {note ? <p className="sec-note">{note}</p> : null}
    </div>
  );
}
