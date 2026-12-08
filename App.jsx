import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'attendease-mbbs-attendance-v1';

const starterSubjects = [
  { id: 'anatomy', name: 'Anatomy', groups: [
    { id: 'theory', label: 'Theory · Large group teaching', planned: 180, target: 75, conducted: 0, attended: 0 },
    { id: 'practical', label: 'Practical · SGT / Tutorials / Seminars', planned: 430, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'physiology', name: 'Physiology', groups: [
    { id: 'theory', label: 'Theory · Large group teaching', planned: 130, target: 75, conducted: 0, attended: 0 },
    { id: 'practical', label: 'Practical · SGT / Tutorials / Seminars', planned: 305, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'biochemistry', name: 'Biochemistry', groups: [
    { id: 'theory', label: 'Theory · Large group teaching', planned: 82, target: 75, conducted: 0, attended: 0 },
    { id: 'practical', label: 'Practical · SGT / Tutorials / Seminars', planned: 157, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'ece', name: 'Early Clinical Exposure (ECE)', groups: [
    { id: 'practical', label: 'SGT / Practical / Tutorials', planned: 27, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'community', name: 'Community Medicine', groups: [
    { id: 'theory', label: 'Theory · Large group teaching', planned: 20, target: 75, conducted: 0, attended: 0 },
    { id: 'practical', label: 'Practical · SGT / Tutorials / Seminars', planned: 20, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'fap', name: 'Family Adoption Programme (FAP)', groups: [
    { id: 'practical', label: 'SGT / Practical / Tutorials', planned: 24, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'aetcom', name: 'AETCOM', groups: [
    { id: 'practical', label: 'SGT / Practical / Tutorials', planned: 26, target: 80, conducted: 0, attended: 0 }
  ]},
  { id: 'foundation', name: 'Foundation Course', groups: [
    { id: 'other', label: 'Unclassified teaching hours', planned: 80, target: null, conducted: 0, attended: 0 }
  ]},
  { id: 'sports', name: 'Sports and extra-curricular activities', groups: [
    { id: 'other', label: 'Unclassified teaching hours', planned: 10, target: null, conducted: 0, attended: 0 }
  ]}
];

function loadSubjects() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : starterSubjects;
  } catch {
    return starterSubjects;
  }
}

function getStats(group) {
  const { attended, conducted, target } = group;
  const percentage = conducted > 0 ? (attended / conducted) * 100 : 0;
  if (target == null) return { percentage, needed: null, skippable: null, status: 'Choose target' };
  const needed = percentage >= target ? 0 : Math.ceil((target * conducted - attended) / (1 - target / 100));
  const skippable = percentage >= target ? Math.max(0, Math.floor(attended / (target / 100) - conducted + 1e-9)) : 0;
  return {
    percentage,
    needed,
    skippable,
    status: conducted === 0 ? 'Not started' : percentage >= target ? 'Eligible' : 'Below target'
  };
}

function App() {
  const [subjects, setSubjects] = useState(loadSubjects);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPlanned, setNewPlanned] = useState('30');
  const [newType, setNewType] = useState('theory');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
  }, [subjects]);

  const allGroups = useMemo(() => subjects.flatMap(s => s.groups.map(g => ({ ...g, subjectName: s.name }))), [subjects]);
  const totalConducted = allGroups.reduce((sum, g) => sum + Number(g.conducted || 0), 0);
  const totalAttended = allGroups.reduce((sum, g) => sum + Number(g.attended || 0), 0);
  const overall = totalConducted ? (totalAttended / totalConducted) * 100 : 0;

  function updateGroup(subjectId, groupId, field, value) {
    const numeric = field === 'target' ? (value === '' ? null : Number(value)) : Math.max(0, Number(value) || 0);
    setSubjects(current => current.map(subject => subject.id !== subjectId ? subject : {
      ...subject,
      groups: subject.groups.map(group => {
        if (group.id !== groupId) return group;
        const next = { ...group, [field]: numeric };
        if (next.attended > next.conducted) next.attended = next.conducted;
        return next;
      })
    }));
  }

  function addSubject(e) {
    e.preventDefault();
    const name = newName.trim();
    const planned = Number(newPlanned);
    if (!name || !Number.isFinite(planned) || planned < 0) return;
    const id = `custom-${Date.now()}`;
    setSubjects(current => [...current, {
      id, name,
      groups: [{ id: newType, label: newType === 'theory' ? 'Theory · Large group teaching' : 'Practical · SGT / Tutorials / Seminars',
        planned, target: newType === 'theory' ? 75 : 80, conducted: 0, attended: 0 }]
    }]);
    setNewName(''); setNewPlanned('30'); setShowForm(false);
  }

  function deleteSubject(id) {
    if (window.confirm('Delete this subject and its attendance details?')) {
      setSubjects(current => current.filter(s => s.id !== id));
    }
  }

  function resetAll() {
    if (window.confirm('Reset all attendance entries to zero? Your subject list and planned hours will remain.')) {
      setSubjects(current => current.map(s => ({ ...s, groups: s.groups.map(g => ({ ...g, conducted: 0, attended: 0 })) })));
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">A</span><span>AttendEase</span></a>
        <span className="saved-label"><span className="saved-dot" /> Saved on this device</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">PHASE 1 · MBBS</p>
          <h1>Your attendance,<br /><span>made simple.</span></h1>
          <p className="hero-copy">Track theory and practical attendance separately and stay ahead of your minimum requirements.</p>
        </div>
        <div className="overall-card">
          <span className="overline">Overall attendance</span>
          <strong>{overall.toFixed(1)}%</strong>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(overall, 100)}%` }} /></div>
          <small>{totalAttended} attended out of {totalConducted} conducted classes</small>
        </div>
      </section>

      <section className="rules-row">
        <div className="rule-card theory-rule"><span className="rule-icon">T</span><div><b>Theory</b><small>Large group teaching</small></div><strong>75%</strong></div>
        <div className="rule-card practical-rule"><span className="rule-icon">P</span><div><b>Practical / SGT</b><small>Small group, practicals, tutorials</small></div><strong>80%</strong></div>
      </section>

      <div className="section-heading">
        <div><p className="eyebrow">YOUR SUBJECTS</p><h2>Attendance tracker</h2></div>
        <div className="heading-actions">
          <button className="button button-light" onClick={resetAll}>Reset entries</button>
          <button className="button button-primary" onClick={() => setShowForm(v => !v)}>＋ Add subject</button>
        </div>
      </div>

      {showForm && <form className="add-form" onSubmit={addSubject}>
        <label>Subject name<input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Pharmacology" required /></label>
        <label>Planned sessions<input type="number" min="0" value={newPlanned} onChange={e => setNewPlanned(e.target.value)} required /></label>
        <label>Class type<select value={newType} onChange={e => setNewType(e.target.value)}><option value="theory">Theory · 75%</option><option value="practical">Practical / SGT · 80%</option></select></label>
        <button className="button button-primary" type="submit">Save subject</button>
      </form>}

      <section className="subject-list">
        {subjects.map(subject => (
          <article className="subject-card" key={subject.id}>
            <div className="subject-title-row">
              <h3>{subject.name}</h3>
              <button className="delete-button" onClick={() => deleteSubject(subject.id)} aria-label={`Delete ${subject.name}`}>Delete</button>
            </div>
            {subject.groups.map(group => {
              const stats = getStats(group);
              const progress = group.conducted ? Math.min(100, stats.percentage) : 0;
              return <div className="attendance-group" key={group.id}>
                <div className="group-heading">
                  <div><b>{group.label}</b><span>Planned: {group.planned} hours / sessions</span></div>
                  <span className={`status ${stats.status === 'Eligible' ? 'good' : stats.status === 'Below target' ? 'bad' : 'neutral'}`}>{stats.status}</span>
                </div>
                <div className="entry-grid">
                  <label>Classes conducted<input type="number" min="0" value={group.conducted} onChange={e => updateGroup(subject.id, group.id, 'conducted', e.target.value)} /></label>
                  <label>Classes attended<input type="number" min="0" max={group.conducted} value={group.attended} onChange={e => updateGroup(subject.id, group.id, 'attended', e.target.value)} /></label>
                  <label>Minimum target<select value={group.target ?? ''} onChange={e => updateGroup(subject.id, group.id, 'target', e.target.value)}><option value="">Select target</option><option value="75">75% · Theory</option><option value="80">80% · Practical</option></select></label>
                </div>
                <div className="stats-row">
                  <div><span>Attendance</span><strong>{group.conducted ? `${stats.percentage.toFixed(2)}%` : '—'}</strong></div>
                  <div><span>To reach target</span><strong>{group.target == null || !group.conducted ? '—' : stats.needed === 0 ? 'Target met' : `Attend ${stats.needed} in a row`}</strong></div>
                  <div><span>Can skip</span><strong>{group.target == null || !group.conducted || stats.status !== 'Eligible' ? '—' : `${stats.skippable} classes`}</strong></div>
                </div>
                <div className="mini-progress"><div style={{ width: `${progress}%` }} /></div>
                {group.target == null && <p className="hint">The source table gives only a combined total for this item. Choose the applicable attendance target once your college confirms it.</p>}
                {group.attended > group.conducted && <p className="hint">Attended classes cannot exceed conducted classes.</p>}
              </div>;
            })}
          </article>
        ))}
      </section>
      <footer><span>AttendEase · Phase 1 MBBS</span><span>Your entries are stored locally in this browser.</span></footer>
    </main>
  );
}

export default App;
