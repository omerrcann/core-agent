// Ekrana HTML olarak yazılan her şey bu dosyadan geçer.
// Kullanıcı metni kaçışlanır (escape), model çıktısı ise Markdown'a çevrildikten sonra
// DOMPurify ile temizlenir. Böylece mesajın içindeki <script>, onerror=... gibi
// kodlar tarayıcıda çalışmaz.

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function renderMarkdown(text) {
    const safeHtml = DOMPurify.sanitize(marked.parse(text || ''));

    // Kod bloklarını DOM üzerinden sarıyoruz. Kodun içeriği kaçışlı (escaped) kaldığı için
    // model bir HTML örneği yazdığında örnek çalıştırılmaz, metin olarak gösterilir.
    const template = document.createElement('template');
    template.innerHTML = safeHtml;
    template.content.querySelectorAll('pre > code').forEach(code => {
        const langClass = [...code.classList].find(c => c.startsWith('language-'));
        const lang = langClass ? langClass.slice('language-'.length) : 'code';
        const pre = code.parentElement;

        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';
        wrapper.innerHTML = `
            <div class="code-block-header">
                <span class="code-lang">${escapeHtml(lang.toUpperCase())}</span>
                <button class="copy-code-btn" onclick="copyCodeSnippet(this)">COPY</button>
            </div>`;
        pre.replaceWith(wrapper);
        wrapper.appendChild(pre);
    });
    return template.innerHTML;
}
