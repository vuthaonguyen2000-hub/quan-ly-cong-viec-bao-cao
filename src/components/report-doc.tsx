import { projColor } from '@/components/ui';
import { Bars, Donut } from './charts';
import { accent } from '@/lib/themes';

const HEALTH = { good: 'Đúng tiến độ', risk: 'Có rủi ro', late: 'Chậm' } as const;
const LK: Record<string, string> = { done: 'Xong', doing: 'Đang làm', plan: 'Kế hoạch', issue: 'Vướng', goal: 'KPI', note: 'Ghi chú' };
const SERIES = () => accent().series;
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
            <div className="kind">{m.kindName || 'Báo cáo kết quả'}</div>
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

      {on('closure') && <>{H('Thông tin dự án')}
        {!m.closure ? <p className="note">Hãy chọn một dự án cụ thể để lập báo cáo tổng kết.</p> : <>
          <table><tbody>
            <tr><td style={{ width: '32%' }}><b>Tên dự án</b></td><td>{m.closure.name}{m.closure.code ? ` (${m.closure.code})` : ''}</td></tr>
            {m.closure.unit && <tr><td><b>Đơn vị thực hiện</b></td><td>{m.closure.unit}</td></tr>}
            <tr><td><b>Thời gian kế hoạch</b></td><td>{vn(m.closure.start) || '–'} → {vn(m.closure.end) || '–'}</td></tr>
            <tr><td><b>Hoàn thành thực tế</b></td><td>{vn(m.closure.actualEnd) || 'Chưa có'}{m.closure.end && m.closure.actualEnd ? ` (${m.closure.actualEnd <= m.closure.end ? 'đúng/sớm hạn' : 'trễ hạn'})` : ''}</td></tr>
            <tr><td><b>Trạng thái · Tiến độ</b></td><td>{m.closure.status} · {m.closure.progress}%</td></tr>
            <tr><td><b>Khối lượng</b></td><td>{m.closure.doneAll}/{m.closure.total} công việc hoàn thành{m.closure.hours ? ` · ${fmtNum(m.closure.hours)} giờ` : ''}</td></tr>
          </tbody></table>
          {m.closure.purpose && <><p><b>Mục tiêu:</b></p>{lines(m.closure.purpose).map((x, j) => <p key={j}>{x}</p>)}</>}
          {m.closure.outcomes && <><p><b>Kết quả đầu ra:</b></p><ul>{lines(m.closure.outcomes).map((x, j) => <li key={j}>{x.replace(/^[-•*]\s*/, '')}</li>)}</ul></>}
        </>}</>}

      {on('kpi') && <>{H('Tổng quan kết quả')}
        <div className="kp">
          <div><b>{m.k.done}</b><span>Việc hoàn thành</span><i>{delta(m.k.done, m.k.prevDone)} so với {m.period.unit} trước</i></div>
          <div><b>{m.k.doing}</b><span>Đang triển khai</span></div>
          <div><b>{m.k.late}</b><span>Trễ hạn</span></div>
          <div><b>{m.k.rate === null ? '–' : m.k.rate + '%'}</b><span>Hoàn thành đúng hạn</span></div>
        </div>
        {lines(m.summary).map((x, j) => <p key={j}>{x}</p>)}</>}

      {on('hl') && m.hl && <>{H('Điểm nổi bật')}
        <div className="hl2"><div><b>Kết quả nổi bật</b>{m.hl.wins.length ? <ul>{m.hl.wins.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p className="note">Chưa có việc hoàn thành trong kỳ.</p>}</div>
          <div><b>Cần lãnh đạo lưu ý</b>{m.hl.risks.length ? <ul>{m.hl.risks.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p className="note">Không có rủi ro đáng kể.</p>}</div></div></>}

      {on('status') && m.status && m.status.length > 0 && <>{H('Tình trạng các dự án')}
        <table><thead><tr><th style={{ width: '30%' }}>Dự án</th><th style={{ width: 110 }}>Tình trạng</th><th style={{ width: 80 }}>Tiến độ</th><th style={{ width: 92 }}>Kết thúc</th><th style={{ width: 70 }}>Việc mở</th><th>Mốc tiếp theo</th></tr></thead><tbody>
          {m.status.map((x, j) => <tr key={j}><td>{x.name}</td><td className="c"><span className={'rag ' + x.health}>{HEALTH[x.health]}</span></td><td className="c">{x.progress}%{x.expected !== null ? <div className="note" style={{ fontSize: '0.85em' }}>KH {x.expected}%</div> : null}</td><td className="c">{vn(x.end) || '–'}</td><td className="c">{x.open}{x.late ? <div className="down" style={{ fontSize: '0.85em' }}>{x.late} trễ</div> : null}</td><td>{x.next || '–'}</td></tr>)}
        </tbody></table></>}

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

      {on('gap') && m.gap && m.gap.length > 0 && <>{H('Khoảng cách tới mục tiêu')}
        <table><thead><tr><th>Chỉ tiêu</th><th>Mục tiêu</th><th>Đạt</th><th>Còn thiếu</th><th>Cần đạt mỗi tháng</th><th>Hạn</th></tr></thead><tbody>
          {m.gap.map((g, j) => <tr key={j}><td>{g.name}{g.unit ? ` (${g.unit})` : ''}<div className="gbar"><b style={{ width: Math.min(100, g.pct) + '%' }} /></div></td><td className="c">{fmtNum(g.target)}</td><td className="c">{fmtNum(g.actual)} <span className="note">({g.pct}%)</span></td><td className={'c ' + (g.gap ? 'down' : 'up')}>{g.gap ? fmtNum(g.gap) : 'Đã đạt'}</td><td className="c">{g.perMonth !== null ? fmtNum(g.perMonth) : '–'}</td><td className="c">{vn(g.end) || '–'}</td></tr>)}
        </tbody></table></>}

      {on('variance') && m.variance && <>{H('Chênh lệch kế hoạch – thực tế')}
        <div className="kp kp3"><div><b>{m.variance.early}</b><span>Xong sớm hạn</span></div><div><b>{m.variance.ontime}</b><span>Đúng hạn</span></div><div><b>{m.variance.late}</b><span>Trễ hạn</span></div><div><b>{m.variance.avg === null ? '–' : (m.variance.avg > 0 ? '+' : '') + fmtNum(m.variance.avg)}</b><span>Chênh lệch TB (ngày)</span></div></div>
        {m.variance.rows.length > 0 && <table><thead><tr><th style={{ width: 40 }}>TT</th><th>Công việc</th><th>Hạn kế hoạch</th><th>Hoàn thành</th><th>Chênh lệch</th></tr></thead><tbody>
          {m.variance.rows.map((x, j) => <tr key={j}><td className="c">{j + 1}</td><td>{x.title}</td><td className="c">{vn(x.due)}</td><td className="c">{vn(x.done)}</td><td className={'c ' + (x.diff > 0 ? 'down' : x.diff < 0 ? 'up' : '')}>{x.diff === 0 ? 'Đúng hạn' : x.diff > 0 ? `Trễ ${x.diff} ngày` : `Sớm ${-x.diff} ngày`}</td></tr>)}
        </tbody></table>}
        {m.variance.overdue.length > 0 && <><p><b>Công việc đang quá hạn:</b></p><ul>{m.variance.overdue.map((x, j) => <li key={j}>{x.title} – hạn {vn(x.due)}, đã quá {x.days} ngày.</li>)}</ul></>}</>}

      {on('people') && m.people && <>{H('Khối lượng và hiệu suất nhân sự')}
        {!m.people.length ? <p className="note">Chưa có dữ liệu.</p> : <table><thead><tr><th>Thành viên</th><th>Việc đang giữ</th><th>Xong trong kỳ</th><th>Đúng hạn</th><th>Giờ làm</th><th>Trễ hạn</th></tr></thead><tbody>
          {m.people.map((x, j) => <tr key={j}><td>{x.name}</td><td className="c">{x.open}</td><td className="c"><b>{x.done}</b></td><td className="c">{x.ontime === null ? '–' : x.ontime + '%'}</td><td className="c">{fmtNum(x.hours)}</td><td className={'c ' + (x.late ? 'down' : '')}>{x.late}</td></tr>)}
        </tbody></table>}</>}

      {on('time') && m.time && <>{H('Thời gian làm việc')}
        {!m.time.total ? <p className="note">Chưa ghi nhận số giờ cho các việc hoàn thành trong kỳ. Ghi số giờ khi nhập liệu (ví dụ “3h”) để có báo cáo này.</p> : <>
          <p>Tổng thời gian ghi nhận: <b>{fmtNum(m.time.total)} giờ</b>.</p>
          <div className="charts"><div><b>Theo dự án</b>{m.time.byProject.map((x, j) => <div className="pb" key={j}><span>{x.name}</span><div className="tr"><b style={{ width: Math.round((x.h / m.time.total) * 100) + '%', background: formal ? undefined : SERIES()[j % 8] }} /></div><strong>{fmtNum(x.h)}h</strong></div>)}</div>
            <div><b>Theo người</b>{m.time.byPerson.map((x, j) => <div className="pb" key={j}><span>{x.name}</span><div className="tr"><b style={{ width: Math.round((x.h / m.time.total) * 100) + '%', background: formal ? undefined : SERIES()[(j + 3) % 8] }} /></div><strong>{fmtNum(x.h)}h</strong></div>)}</div></div>
          {m.time.top.length > 0 && <><p><b>Việc tốn nhiều thời gian nhất:</b></p><ul>{m.time.top.map((x, j) => <li key={j}>{x.title} – {fmtNum(x.h)} giờ</li>)}</ul></>}</>}</>}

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

      {on('log') && m.log && <>{H('Nhật ký làm việc')}
        {!m.log.length ? <p className="note">Chưa có nhật ký nhập hằng ngày trong kỳ.</p> : <table><thead><tr><th style={{ width: 100 }}>Ngày</th><th>Nội dung</th></tr></thead><tbody>
          {m.log.map((x, j) => <tr key={j}><td className="c"><b>{vn(x.date)}</b>{x.who ? <div className="note" style={{ fontSize: '0.85em' }}>{x.who}</div> : null}</td><td>{x.items.map((it, k) => <div key={k}><span className={'lk ' + it.kind}>{LK[it.kind] || ''}</span> {it.title}{it.start ? <span className="note"> ({it.start})</span> : null}</div>)}</td></tr>)}
        </tbody></table>}</>}

      {on('risk') && m.risks && <>{H('Danh sách rủi ro')}
        {!m.risks.length ? <p className="note">Không có rủi ro hoặc việc trễ hạn.</p> : <table><thead><tr><th style={{ width: 86 }}>Mức độ</th><th style={{ width: '38%' }}>Rủi ro / vấn đề</th><th>Dự án</th><th>Phụ trách</th><th>Hạn</th></tr></thead><tbody>
          {m.risks.map((x, j) => <tr key={j}><td className="c"><span className={'rag ' + (x.level === 'Cao' ? 'late' : x.level === 'Thấp' ? 'good' : 'risk')}>{x.level}</span></td><td><b>{x.title}</b>{x.text ? <div>{x.text}</div> : null}</td><td>{x.project}</td><td>{x.who || '–'}</td><td className="c">{vn(x.due) || '–'}</td></tr>)}
        </tbody></table>}</>}

      {on('issue') && <>{H('Khó khăn, vướng mắc')}
        {m.issues.length ? <ul>{m.issues.map((x, j) => <li key={j}><b>{x.title}</b> {x.text}</li>)}</ul> : <p className="note">Không có khó khăn, vướng mắc đáng kể.</p>}</>}

      {on('plan') && <>{H('Kế hoạch ' + lcFirst(m.next.label))}
        {m.plan.length ? <ul>{m.plan.map((x, j) => <li key={j}>{x.text}{x.due ? ` – hạn ${vn(x.due)}` : ''}.</li>)}</ul> : <p className="note">Chưa có kế hoạch cho kỳ tới.</p>}</>}

      {on('plant') && m.plant && <>{H('Kế hoạch chi tiết ' + lcFirst(m.next.label))}
        {!m.plant.length ? <p className="note">Chưa có kế hoạch.</p> : <table><thead><tr><th style={{ width: 40 }}>TT</th><th>Công việc</th><th>Dự án</th><th>Phụ trách</th><th>Hạn</th><th>Ưu tiên</th></tr></thead><tbody>
          {m.plant.map((x, j) => <tr key={j}><td className="c">{j + 1}</td><td>{x.title}{x.status === 'Trễ hạn' ? <b className="down"> (trễ hạn)</b> : null}</td><td>{x.project}</td><td>{x.who || '–'}</td><td className="c">{vn(x.due) || '–'}</td><td className="c">{x.priority}</td></tr>)}
        </tbody></table>}</>}

      {on('prop') && lines(m.proposals).length > 0 && <>{H(m.prop2 || 'Đề xuất, kiến nghị')}<ul>{lines(m.proposals).map((x, j) => <li key={j}>{x}</li>)}</ul></>}

      {on('sig') && <div className="sig"><div /><div><b>Người báo cáo</b><span className="note">(Ký, ghi rõ họ tên)</span><div className="nm">{m.header.author}</div>{m.header.position && <div>{m.header.position}</div>}</div></div>}
    </article>
  );
}
