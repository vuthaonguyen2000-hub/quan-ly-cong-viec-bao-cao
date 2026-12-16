import { projColor } from '@/components/ui';
import { Bars, Donut } from './charts';
import { ROMAN, fmtNum, type ReportModel } from '@/lib/report';
import { lcFirst, lines, pad, vn } from '@/lib/dates';

function dateLine(m: ReportModel) {
  const d = new Date(m.generatedAt);
  return `${m.header.place ? m.header.place + ', ' : ''}ngày ${pad(d.getDate())} tháng ${pad(d.getMonth() + 1)} năm ${d.getFullYear()}`;
}
export function delta(a: number | null, b: number | null, unit = '') {
  if (a === null || b === null) return '–';
  const d = Math.round((a - b) * 100) / 100; if (!d) return 'Không đổi';
  return `${d > 0 ? '+' : '−'}${fmtNum(Math.abs(d))}${unit}`;
}

export function ReportDocument({ m }: { m: ReportModel }) {
  const on = (k: string) => m.secs.includes(k as never);
  const formal = m.style === 'formal';
  let n = 0; const H = (t: string) => formal ? <h3>{ROMAN[n++]}. {t}</h3> : <h3><span className="num">{pad(++n)}</span>{t}</h3>;
  const groups: Record<string, ReportModel['done']> = {};
  m.done.forEach((t) => { (groups[t.group] = groups[t.group] || []).push(t); });
  const d = new Date(m.generatedAt);
  let i = 0;
  return (
    <article className={'paper ' + m.style} id="report-paper">
      {on('cover') && (formal ? (
        <section className="cover">
          <div className="cu">{m.header.parent && <span>{m.header.parent}</span>}<b>{m.header.unit}</b></div>
          <div>
            <div className="kind">BÁO CÁO</div>
            <h1>{m.header.title}</h1>
            <div className="orn" />
            <div className="per">{m.period.label}</div>
            {m.header.scope && <div style={{ marginTop: 6 }}>{m.header.scope}</div>}
          </div>
          <div className="by">
            <span>Kính gửi: <b>{m.header.recipient}</b></span>
            {m.header.author && <span>Người báo cáo: <b>{m.header.author}</b></span>}
            {m.header.position && <span>Chức danh: {m.header.position}</span>}
          </div>
          <div>{m.header.place ? m.header.place + ', ' : ''}tháng {pad(d.getMonth() + 1)} năm {d.getFullYear()}</div>
        </section>
      ) : (
        <section className="cover">
          <div className="deco" /><div className="deco2" />
          <div className="band"><div className="org">{m.header.parent && <small>{m.header.parent}</small>}{m.header.unit || 'Đơn vị công tác'}</div><span className="tag">Báo cáo {m.period.unit}</span></div>
          <div className="mid">
            <div className="kind">Báo cáo kết quả</div>
            <h1>{m.header.title}</h1>
            <div className="orn" />
            <div className="per">{m.period.label}</div>
            {m.header.scope && <div className="scope">{m.header.scope}</div>}
          </div>
          <div className="meta">
            <div><span>Kính gửi</span><b>{m.header.recipient}</b></div>
            <div><span>Người báo cáo</span><b>{m.header.author || '—'}</b>{m.header.position && <div className="note" style={{ fontSize: '0.9em' }}>{m.header.position}</div>}</div>
            <div><span>Ngày lập</span><b>{pad(d.getDate())}/{pad(d.getMonth() + 1)}/{d.getFullYear()}</b>{m.header.place && <div className="note" style={{ fontSize: '0.9em' }}>{m.header.place}</div>}</div>
          </div>
        </section>
      ))}
      <div className="hd"><div className="u">{m.header.parent && <small>{m.header.parent}</small>}{m.header.unit || 'Đơn vị công tác'}</div><div className="dt">{dateLine(m)}</div></div>
      <h1 className="t">{m.header.title}</h1>
      <div className="sub">{m.period.label}</div>
      {m.header.scope && <div className="sub" style={{ fontWeight: 400 }}>{m.header.scope}</div>}
      <div className="to">Kính gửi: {m.header.recipient}</div>

      {on('kpi') && <>{H('Tổng quan kết quả')}
        <div className="kp">
          <div><b>{m.k.done}</b><span>Việc hoàn thành</span><i>{delta(m.k.done, m.k.prevDone)} so với {m.period.unit} trước</i></div>
          <div><b>{m.k.doing}</b><span>Đang triển khai</span></div>
          <div><b>{m.k.late}</b><span>Trễ hạn</span></div>
          <div><b>{m.k.rate === null ? '–' : m.k.rate + '%'}</b><span>Hoàn thành đúng hạn</span></div>
        </div>
        {lines(m.summary).map((x, j) => <p key={j}>{x}</p>)}</>}

      {on('cmp') && <>{H('So sánh với kỳ trước')}
        <table><thead><tr><th>Chỉ số</th><th>{m.prev.label}</th><th>{m.period.label}</th><th>Thay đổi</th></tr></thead><tbody>
          {([['Số việc hoàn thành', m.pst.done, m.cur.done, ''], ['Số việc đến hạn trong kỳ', m.pst.due, m.cur.due, ''], ['Tỷ lệ việc đến hạn được hoàn thành đúng hạn (%)', m.pst.ontime, m.cur.ontime, ' điểm %'], ['Số giờ làm việc ghi nhận', m.pst.hours, m.cur.hours, ' giờ']] as [string, number | null, number | null, string][]).map(([l, a, b, u]) => {
            const dd = a === null || b === null ? 0 : b - a;
            return <tr key={l}><td>{l}</td><td className="c">{a === null ? '–' : fmtNum(a)}</td><td className="c"><b>{b === null ? '–' : fmtNum(b)}</b></td><td className={'c ' + (dd > 0 ? 'up' : dd < 0 ? 'down' : '')}>{delta(b, a, u)}</td></tr>;
          })}
        </tbody></table></>}

      {on('chart') && <>{H('Biểu đồ')}
        <div className="charts">
          <figure><Donut id="rep-donut" formal={formal} data={[['Hoàn thành', m.sc.done], ['Đang làm', m.sc.doing], ['Trễ hạn', m.sc.late], ['Chưa bắt đầu', m.sc.todo]]} /><figcaption>Cơ cấu công việc trong kỳ</figcaption></figure>
          <figure><Bars id="rep-bars" formal={formal} data={m.buckets} /><figcaption>Số việc hoàn thành theo {m.bucketUnit}</figcaption></figure>
        </div></>}

      {on('prog') && m.projects.length > 0 && <>{H('Tiến độ các dự án')}
        {m.projects.map((p, j) => <div className="pb" key={j}><span>{p.name}</span><div className="tr"><b style={{ width: p.progress + '%', background: formal ? undefined : projColor({ color: p.color } as never) }} /></div><strong>{p.progress}%</strong></div>)}</>}

      {on('goals') && m.goals.length > 0 && <>{H('Kết quả thực hiện chỉ tiêu')}
        <table><thead><tr><th style={{ width: 40 }}>TT</th><th>Chỉ tiêu</th><th>Kế hoạch</th><th>Thực hiện</th><th>Tỷ lệ</th><th>Đánh giá</th></tr></thead><tbody>
          {m.goals.map((g, j) => <tr key={j}><td className="c">{j + 1}</td><td>{g.name}{g.unit ? ` (${g.unit})` : ''}</td><td className="c">{fmtNum(g.target)}</td><td className="c">{fmtNum(g.actual)}</td><td className="c">{g.pct}%</td><td className={'c ' + (g.pct >= 100 ? 'up' : g.verdict === 'Chưa đạt' ? 'down' : '')}>{g.verdict}</td></tr>)}
        </tbody></table></>}

      {on('done') && <>{H('Kết quả đạt được')}
        {!m.done.length ? <p className="note">Không có công việc hoàn thành trong kỳ.</p> :
          <table><thead><tr><th style={{ width: 40 }}>TT</th><th>Nội dung công việc</th><th style={{ width: 96 }}>Hoàn thành</th><th>Kết quả</th></tr></thead><tbody>
            {Object.entries(groups).map(([g, ts]) => [<tr key={'g' + g}><td colSpan={4} className="g">{g}</td></tr>, ...ts.map((t) => <tr key={g + (i)}><td className="c">{++i}</td><td>{t.title}{t.who ? <span className="note"> ({t.who})</span> : null}</td><td className="c">{vn(t.date)}</td><td>{t.result}</td></tr>)])}
          </tbody></table>}</>}

      {on('doing') && <>{H('Công việc đang triển khai')}
        {!m.doing.length ? <p className="note">Không có công việc đang triển khai.</p> :
          <table><thead><tr><th style={{ width: 40 }}>TT</th><th>Nội dung công việc</th><th>Dự án</th><th style={{ width: 72 }}>Tiến độ</th><th style={{ width: 96 }}>Hạn</th></tr></thead><tbody>
            {m.doing.map((t, j) => <tr key={j}><td className="c">{j + 1}</td><td>{t.title}{t.late && <b> (trễ hạn)</b>}{t.who ? <span className="note"> ({t.who})</span> : null}</td><td>{t.project}</td><td className="c">{t.progress}%</td><td className="c">{vn(t.due)}</td></tr>)}
          </tbody></table>}</>}

      {on('issue') && <>{H('Khó khăn, vướng mắc')}
        {m.issues.length ? <ul>{m.issues.map((x, j) => <li key={j}><b>{x.title}</b> {x.text}</li>)}</ul> : <p className="note">Không có khó khăn, vướng mắc đáng kể.</p>}</>}

      {on('plan') && <>{H('Kế hoạch ' + lcFirst(m.next.label))}
        {m.plan.length ? <ul>{m.plan.map((x, j) => <li key={j}>{x.text}{x.due ? ` – hạn ${vn(x.due)}` : ''}.</li>)}</ul> : <p className="note">Chưa có kế hoạch cho kỳ tới.</p>}</>}

      {on('prop') && lines(m.proposals).length > 0 && <>{H('Đề xuất, kiến nghị')}<ul>{lines(m.proposals).map((x, j) => <li key={j}>{x}</li>)}</ul></>}

      {on('sig') && <div className="sig"><div /><div><b>Người báo cáo</b><span className="note">(Ký, ghi rõ họ tên)</span><div className="nm">{m.header.author}</div>{m.header.position && <div>{m.header.position}</div>}</div></div>}
    </article>
  );
}
