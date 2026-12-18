import useDataset from "../hooks/useDataset";

export default function DatasetInfo({ hasStatus }: { hasStatus: boolean }) {
  const entry = useDataset();
  return (
    <div className="dataset-info text-sm text-slate-300" id="data">
      {!hasStatus && <span>Snapshot · {entry.summary}</span>}
      <a href={entry.file} download>Download JSON</a>
      <details id="methodology">
        <summary>Source and scope</summary>
        <div className="space-y-3 mt-3">
          {hasStatus && <p>{entry.summary}</p>}
          <p>These figures describe the full dataset. Interactive filters apply to the dashboard below.</p>
          <p>{entry.source} · Compiled <time dateTime={entry.compiledOn}>{entry.compiledOn}</time></p>
          <p>{entry.note}</p>
          <div className="section-scroll-x">
            <table className="text-left text-sm">
              <caption>{entry.schema.mainEntity.variableMeasured} · sample from the full snapshot</caption>
              <thead><tr>{entry.columns.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
              <tbody>{entry.sample.map(row => (
                <tr key={row[0]}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
          <a href={entry.file}>View dataset in JSON</a>
        </div>
      </details>
    </div>
  );
}
