export async function initLandscapes() {
  const button = document.querySelector('#landscapes-open');
  const dialog = document.createElement('dialog');
  dialog.className = 'landscape-dialog';
  dialog.setAttribute('aria-labelledby', 'landscape-title');
  dialog.innerHTML = '<div class="landscape-heading"><h2 id="landscape-title">校園地景地圖</h2><button type="button" class="secondary">關閉 ×</button></div><p>選擇地景，閱讀簡介、掃描 QR Code 或直接觀看影片。</p><details><summary>查看地景導覽圖（1～12）</summary><img class="landscape-map" src="assets/landscapes/map.png" alt="閱見復旦，步步皆景，地景 1 至 12 導覽圖" loading="lazy"></details><label>尋找地景 <input type="search" placeholder="輸入名稱或編號" aria-label="尋找地景"></label><div class="landscape-cards"></div>';
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  const cards = dialog.querySelector('.landscape-cards');
  const search = dialog.querySelector('input');
  let items;
  try {
    const response = await fetch('./data/landscapes.json?v=0.9.16');
    if (!response.ok) throw Error();
    items = await response.json();
  } catch {
    button.textContent = '地景地圖暫時無法載入';
    return;
  }
  function render() {
    const term = search.value.trim();
    cards.replaceChildren();
    for (const item of items.filter(item => (item.id + item.name + item.description).includes(term))) {
      const article = document.createElement('article');
      const title = document.createElement('h3');
      title.textContent = item.id + '. ' + item.name;
      const description = document.createElement('p');
      description.textContent = item.description;
      article.append(title, description);
      if (item.video) {
        const link = document.createElement('a');
        link.href = item.video;
        link.target = '_blank';
        link.rel = 'noopener';
        link.className = 'landscape-video';
        const qr = document.createElement('img');
        qr.src = item.qr;
        qr.width = qr.height = 112;
        qr.alt = item.name + '影片 QR Code';
        qr.loading = 'lazy';
        const text = document.createElement('span');
        text.textContent = '觀看影片 ↗';
        link.append(qr, text);
        article.append(link);
      } else {
        const pending = document.createElement('p');
        pending.textContent = '影片待補';
        pending.className = 'landscape-pending';
        article.append(pending);
      }
      if (item.walk) {
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'secondary';
        go.textContent = '前往 3D 場景';
        go.onclick = () => {
          dialog.close();
          if (document.querySelector('#walk-panel').hidden) document.querySelector('#walk-start').click();
          document.querySelector('#walk-' + item.walk).click();
        };
        article.append(go);
      }
      cards.append(article);
    }
    if (!cards.childElementCount) cards.textContent = '找不到符合的地景。';
  }
  search.oninput = render;
  button.onclick = () => { render(); dialog.showModal(); };
  button.disabled = false;
  if (new URLSearchParams(location.search).get('area') === 'landscapes') button.click();
}
