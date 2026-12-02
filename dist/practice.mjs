const labRecordKey = 'goodgoodstudy:lab-results:v1';
const practiceStatuses = ['correct','incorrect','reviewed'];

export function readLabResults() {
  try {
    const saved = JSON.parse(localStorage.getItem(labRecordKey) ?? '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export function labResultEntries(saved) {
  if (!saved || typeof saved !== 'object') return [];
  return Object.entries(saved).flatMap(([index,status]) =>
    /^(0|[1-9]\d*)$/.test(index) && practiceStatuses.includes(status) ? [[Number(index),status]] : []);
}

export function saveLabResult(lab, index, status) {
  const saved = readLabResults();
  const results = Object.fromEntries(labResultEntries(saved[lab]));
  try {
    localStorage.setItem(labRecordKey, JSON.stringify({...saved,[lab]:{...results,[index]:status}}));
    return true;
  } catch {
    return false;
  }
}

export function requestedPracticeQuestion(value, count) {
  return /^(0|[1-9]\d*)$/.test(value ?? '') && Number(value) < count ? Number(value) : null;
}

export function createPractice(results = []) {
  const statuses = new Map(results);
  return {
    record(index, status) { statuses.set(index,status); },
    firstUnanswered(indices) { return indices.find(index => !statuses.has(index)); },
    showSummary(root, indices, openQuestion) {
      const correct = indices.filter(index => statuses.get(index)==='correct');
      const wrong = indices.filter(index => statuses.get(index)==='incorrect');
      const reviewed = indices.filter(index => statuses.get(index)==='reviewed');
      const unanswered = indices.filter(index => !statuses.has(index));
      const counts = [correct.length && `答对 ${correct.length} 道`,wrong.length && `待订正 ${wrong.length} 道`,
        reviewed.length && `完成自评 ${reviewed.length} 道`,unanswered.length && `未作答 ${unanswered.length} 道`].filter(Boolean);
      root.innerHTML = `<div class="practice-summary">
        <h2 class="prompt" tabindex="-1">${unanswered.length ? '练习小结' : '练习完成'}</h2>
        <p>已作答 ${indices.length-unanswered.length} / ${indices.length} 道。${counts.join(' · ')}</p>
        <div class="actions">
          ${unanswered.length ? '<button class="button primary" type="button" data-practice-resume>继续未答题</button>' : ''}
          ${wrong.length ? `<button class="button${unanswered.length?'':' primary'}" type="button" data-practice-review>订正错题</button>` : ''}
          <button class="button" type="button" data-practice-restart>再练一次</button>
          <a class="button" href="#records">查看学习记录</a>
        </div></div>`;
      root.querySelector('[data-practice-resume]')?.addEventListener('click',()=>openQuestion(unanswered[0],true));
      root.querySelector('[data-practice-review]')?.addEventListener('click',()=>openQuestion(wrong[0],true));
      root.querySelector('[data-practice-restart]').addEventListener('click',()=>{
        indices.forEach(index => statuses.delete(index));
        openQuestion(indices[0]);
      });
      root.querySelector('.prompt').focus();
    },
  };
}
