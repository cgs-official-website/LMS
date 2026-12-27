export default function Assignments({ role, user, data, setData, mine, saveFiles, File }) {
  const teacher = role === "Instructor";
  const titleOf = (id) => data.courses.find((c) => c.id === Number(id))?.title;
  const tasks = data.tasks.map((t, i) => ({ ...t, i })).filter((t) => teacher || mine.some((c) => c.id === Number(t.course)));

  const add = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    const [pdf] = await saveFiles([values.get("pdf")]);
    setData((d) => ({ ...d, tasks: [...d.tasks, { course: values.get("course"), text: values.get("text"), pdf }] }));
    form.reset();
  };

  const answer = async (index, input) => {
    const [file] = await saveFiles([...input.files]);
    if (!file) return;
    setData((d) => ({ ...d, tasks: d.tasks.map((t, i) => (i === index ? { ...t, answers: [...(t.answers || []), { by: user, file }] } : t)) }));
    input.value = "";
  };

  return (
    <>
      {teacher && (
        <form className="box" onSubmit={add}>
          <label>Course<select name="course" required>{data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label>Assignment title<input name="text" required /></label>
          <label>Question PDF<input name="pdf" type="file" accept="application/pdf" required /></label>
          <button>Add assignment</button>
        </form>
      )}
      {tasks.length === 0 && <p className="box">No assignments yet.</p>}
      {tasks.map((t) => (
        <div className="box" key={t.i}>
          <h3>{titleOf(t.course)}: {t.text}</h3>
          {t.pdf && <File f={t.pdf} />}
          {!teacher && <label>Upload your answer PDF<input type="file" accept="application/pdf" onChange={(e) => answer(t.i, e.target)} /></label>}
          {(t.answers || []).filter((a) => teacher || a.by === user).map((a) => (
            <div key={a.file.key}><b>Answer by {a.by}</b><File f={a.file} /></div>
          ))}
        </div>
      ))}
    </>
  );
}