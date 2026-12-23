(() => {
  const page = document.currentScript.dataset.page;
  const endpoint = 'https://xrjtlbsedpuslwmmsnpn.supabase.co/rest/v1/rpc/';
  const headers = {
    apikey: 'sb_publishable_0_7PlHPsqyo-veiSnaukEw_AZ-I_9UZ',
    'Content-Type': 'application/json'
  };
  function request(name, params) {
    return fetch(endpoint + name, {
      method: 'POST', headers, body: JSON.stringify(params),
      referrerPolicy: 'no-referrer', credentials: 'omit', keepalive: true
    });
  }
  if (page === 'admin') {
    window.loadStats = (ticket, days) => request('ally_report', {ticket, days});
    return;
  }
  function send(payload) {
    request('ally_track', {payload}).catch(() => {});
  }
  if (page === 'learn') {
    window.recordExam = exam => {
      if (!exam.examId) return;
      const event = {id:exam.examId, level:exam.group, kind:'start'};
      if (exam.ended) {
        event.kind = 'finish';
        event.score = exam.score;
        event.seconds = Math.max(0, Math.min(1800, Math.ceil((exam.ended - exam.started) / 1000)));
      }
      send(event);
    };
  }
  function visit() {
    try {
      const key = 'allybaby.visitor.v1';
      let visitor = localStorage.getItem(key);
      if (!visitor) {
        visitor = crypto.randomUUID();
        localStorage.setItem(key, visitor);
      }
      send({kind:'view', page, visitor});
    } catch {
      // Practice stays available when storage is disabled.
    }
  }
  if (document.prerendering) document.addEventListener('prerenderingchange', visit, {once:true});
  else visit();
  window.addEventListener('pageshow', event => { if (event.persisted) visit(); });
})();
