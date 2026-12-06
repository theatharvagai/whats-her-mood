import React from 'react';

const rows = [
  ['bg-pink', 'Menstrual', 'The bleeding phase. The uterine lining sheds. Cramps, fatigue and lower energy are common. Warmth, rest and snacks help.'],
  ['bg-mint', 'Follicular', 'From the period until ovulation. Estrogen rises, and many people feel more energetic, social and positive.'],
  ['bg-purple', 'Ovulation', 'The fertile window. An egg is released; estrogen and testosterone peak. Often a confident, affectionate stretch with higher libido.'],
  ['bg-blue', 'Luteal', 'After ovulation until the next period. Progesterone rises, then drops. Late in this phase PMS (bloating, irritability, tiredness) can show up.'],
];

export default function Guide() {
  return (
    <details className="clay-card">
      <summary>📖 Understanding the cycle</summary>
      <div className="stack mt-4">
        <div className="table-scroll">
          <table>
            <thead><tr style={{ borderBottom: '2px solid rgba(0,0,0,0.1)' }}><th>Phase</th><th>What it means</th></tr></thead>
            <tbody>
              {rows.map(([c, name, text]) => (
                <tr key={name} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                  <td><span className={c} style={{ padding: '8px 16px', borderRadius: 12, fontWeight: 700, boxShadow: 'var(--clay-shadow-base)', whiteSpace: 'nowrap' }}>{name}</span></td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul style={{ fontSize: 16, lineHeight: 1.6, color: '#444', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <li><strong>Every person is different.</strong> Studies find no single mood pattern that fits everyone (Romans et al. 2012), so the "her own pattern" section built from your logs matters more than the generic tips.</li>
          <li><strong>PMS:</strong> physical and emotional symptoms in the 1–2 weeks before a period (mood swings, tender breasts, cravings, fatigue).</li>
          <li><strong>Estrogen:</strong> the main female sex hormone. Higher levels often lift mood and energy.</li>
          <li><strong>Progesterone:</strong> rises after ovulation; can make someone feel sleepy, calmer or more sensitive.</li>
          <li><strong>Libido:</strong> overall sexual desire.</li>
          <li><strong>How predictions work:</strong> the app starts from averages across 600,000+ real cycles and adapts to her history, ignoring likely forgotten logs. Ovulation is estimated about 13 days before the next period, since that phase is the most stable part of the cycle.</li>
        </ul>
      </div>
    </details>
  );
}
