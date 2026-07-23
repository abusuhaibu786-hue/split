import { useState, useMemo } from 'react'

const COLORS = ['#ff6b6b','#6b9fff','#c8ff3e','#ffd36b','#c56bff','#6bffcc','#ff9f6b','#ff6bc5'];
const getAvatar = (name, i) => ({ bg: COLORS[i % COLORS.length], letter: name.charAt(0).toUpperCase() });
const fmtAmt = v => '₹' + Number(v).toFixed(2);

function App() {
  const [friends, setFriends] = useState(['Arun', 'Priya', 'Karthik']);
  const [newFriend, setNewFriend] = useState('');
  const [expenses, setExpenses] = useState([
    { id:1, name:'Pizza Night', amount:900, paidBy:'Arun', splitAmong:['Arun','Priya','Karthik'] },
    { id:2, name:'Movie Tickets', amount:600, paidBy:'Priya', splitAmong:['Priya','Karthik'] },
  ]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name:'', amount:'', paidBy:'', splitAmong:[] });

  const addFriend = () => {
    const n = newFriend.trim();
    if (n && !friends.includes(n)) { setFriends([...friends, n]); setNewFriend(''); }
  };

  const removeFriend = (f) => {
    setFriends(friends.filter(x => x !== f));
    setExpenses(expenses.filter(e => e.paidBy !== f).map(e => ({
      ...e, splitAmong: e.splitAmong.filter(x => x !== f)
    })).filter(e => e.splitAmong.length > 0));
  };

  const addExpense = () => {
    if (!form.name || !form.amount || !form.paidBy || form.splitAmong.length === 0) return;
    setExpenses([...expenses, { ...form, id: Date.now(), amount: parseFloat(form.amount) }]);
    setForm({ name:'', amount:'', paidBy:'', splitAmong:[] });
    setShowForm(false);
  };

  const toggleSplit = (f) => {
    const s = form.splitAmong;
    setForm({ ...form, splitAmong: s.includes(f) ? s.filter(x=>x!==f) : [...s, f] });
  };

  // Calculate balances
  const settlements = useMemo(() => {
    const bal = {};
    friends.forEach(f => bal[f] = 0);
    expenses.forEach(e => {
      const share = e.amount / e.splitAmong.length;
      e.splitAmong.forEach(f => { bal[f] = (bal[f] || 0) - share; });
      bal[e.paidBy] = (bal[e.paidBy] || 0) + e.amount;
    });

    // Simplify debts
    const debtors = Object.entries(bal).filter(([,v])=>v<-0.01).sort((a,b)=>a[1]-b[1]);
    const creditors = Object.entries(bal).filter(([,v])=>v>0.01).sort((a,b)=>b[1]-a[1]);
    const txns = [];
    let di=0, ci=0;
    const d=[...debtors.map(([k,v])=>[k,Math.abs(v)])], c=[...creditors.map(([k,v])=>[k,v])];
    while(di<d.length && ci<c.length){
      const pay=Math.min(d[di][1], c[ci][1]);
      txns.push({from:d[di][0],to:c[ci][0],amount:pay});
      d[di][1]-=pay; c[ci][1]-=pay;
      if(d[di][1]<0.01) di++; if(c[ci][1]<0.01) ci++;
    }
    return txns;
  }, [expenses, friends]);

  const totalSpent = expenses.reduce((s,e)=>s+e.amount,0);

  return (
    <div className="app">
      <div className="header">
        <div>
          <div className="logo">Split<span>.</span></div>
          <div className="tagline">No more awkward money talks</div>
        </div>
      </div>

      <div className="summary-bar">
        <div className="stat-box">
          <div className="stat-val">{fmtAmt(totalSpent)}</div>
          <div className="stat-lbl">Total spent</div>
        </div>
        <div className="stat-box">
          <div className="stat-val" style={{color:'var(--accent3)'}}>{expenses.length}</div>
          <div className="stat-lbl">Expenses</div>
        </div>
        <div className="stat-box">
          <div className="stat-val" style={{color:'var(--accent2)'}}>{settlements.length}</div>
          <div className="stat-lbl">Settlements</div>
        </div>
      </div>

      <div className="layout">
        {/* LEFT: Friends */}
        <div>
          <div className="panel">
            <div className="panel-title">Friends</div>
            <div className="friend-list">
              {friends.map((f,i) => {
                const av = getAvatar(f,i);
                return (
                  <div key={f} className="friend-row">
                    <div className="avatar" style={{background: av.bg+'22', color: av.bg, border:`1px solid ${av.bg}44`}}>{av.letter}</div>
                    <span className="friend-name">{f}</span>
                    <button className="remove-btn" onClick={()=>removeFriend(f)}>×</button>
                  </div>
                );
              })}
            </div>
            <div className="add-row">
              <input type="text" placeholder="Add friend..." value={newFriend}
                onChange={e=>setNewFriend(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&addFriend()} />
              <button className="btn btn-accent btn-sm" onClick={addFriend}>Add</button>
            </div>
          </div>

          {/* Settlements */}
          {settlements.length > 0 && (
            <div className="panel" style={{marginTop:'1.5rem'}}>
              <div className="panel-title">Who pays whom</div>
              {settlements.map((t,i) => (
                <div key={i} className="settlement-card">
                  <span className="settle-arrow">💸</span>
                  <div className="settle-text">
                    <strong>{t.from}</strong> → <strong>{t.to}</strong>
                  </div>
                  <div className="settle-amount">{fmtAmt(t.amount)}</div>
                </div>
              ))}
            </div>
          )}
          {settlements.length === 0 && expenses.length > 0 && (
            <div className="panel" style={{marginTop:'1.5rem',textAlign:'center',padding:'2rem'}}>
              <div style={{fontSize:'1.8rem',marginBottom:'6px'}}>🎉</div>
              <div style={{color:'var(--accent)',fontFamily:'Syne',fontWeight:700}}>All settled!</div>
              <div style={{color:'var(--muted)',fontSize:'0.82rem',marginTop:'4px'}}>Everyone's even</div>
            </div>
          )}
        </div>

        {/* RIGHT: Expenses */}
        <div className="panel">
          <div className="panel-title">Expenses</div>
          <div className="expense-list">
            {expenses.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">🧾</div>
                <div>No expenses yet. Add one below!</div>
              </div>
            )}
            {expenses.map(e => {
              const i = friends.indexOf(e.paidBy);
              const av = getAvatar(e.paidBy, i);
              return (
                <div key={e.id} className="expense-card">
                  <div className="expense-top">
                    <span className="expense-name">{e.name}</span>
                    <span className="expense-amount">{fmtAmt(e.amount)}</span>
                  </div>
                  <div className="expense-meta" style={{display:'flex',alignItems:'center',gap:6}}>
                    <div className="avatar" style={{width:18,height:18,fontSize:'0.6rem',background:av.bg+'22',color:av.bg,border:`1px solid ${av.bg}44`}}>{av.letter}</div>
                    paid by <strong style={{color:'var(--text)',marginLeft:2}}>{e.paidBy}</strong>
                  </div>
                  <div className="expense-split-tags">
                    {e.splitAmong.map(f=><span key={f} className="split-tag">{f}</span>)}
                    <span style={{fontSize:'0.68rem',color:'var(--muted)',padding:'2px 4px'}}>
                      · {fmtAmt(e.amount/e.splitAmong.length)}/person
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <hr className="section-sep"/>

          {!showForm ? (
            <button className="toggle-form-btn" onClick={()=>{setShowForm(true);setForm({name:'',amount:'',paidBy:friends[0]||'',splitAmong:[...friends]})}}>
              + Add expense
            </button>
          ) : (
            <div className="add-expense-form">
              <div>
                <div className="form-label">Description</div>
                <input type="text" placeholder="e.g. Dinner at Murugan Idli" value={form.name}
                  onChange={e=>setForm({...form,name:e.target.value})} />
              </div>
              <div className="form-row">
                <div>
                  <div className="form-label">Amount (₹)</div>
                  <input type="number" placeholder="0.00" value={form.amount}
                    onChange={e=>setForm({...form,amount:e.target.value})} />
                </div>
                <div>
                  <div className="form-label">Paid by</div>
                  <select value={form.paidBy} onChange={e=>setForm({...form,paidBy:e.target.value})}>
                    {friends.map(f=><option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <div className="form-label">Split among</div>
                <div className="checkbox-group">
                  {friends.map(f=>(
                    <label key={f} className="cb-label">
                      <input type="checkbox" checked={form.splitAmong.includes(f)} onChange={()=>toggleSplit(f)}/>
                      {f}
                    </label>
                  ))}
                </div>
              </div>
              <div style={{display:'flex',gap:8}}>
                <button className="btn btn-accent" style={{flex:1}} onClick={addExpense}>Add expense</button>
                <button className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App
