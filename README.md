# CORE AGENT

CORE AGENT, yerel yapay zeka modelleriyle çalışmak için geliştirilmiş kişisel bir AI arayüzüdür. Proje, herhangi bir frontend framework'ü veya UI kütüphanesi kullanılmadan **HTML5, CSS3 ve Vanilla JavaScript** ile geliştirilmiştir.

Uygulama, yerel bilgisayarda çalışan **Ollama** ile iletişim kurarak yapay zeka modelleriyle sohbet etmeyi sağlar. Yanıtlar streaming olarak alınabilir ve sohbet geçmişi, hafıza, dosya listesi ve uygulama ayarları tarayıcının `localStorage` alanında yönetilebilir.

## Özellikler

* Ollama üzerinden yerel AI modelleriyle sohbet
* Gerçek zamanlı streaming yanıtlar
* Markdown ve kod bloğu desteği (çıktılar DOMPurify ile temizlenir, HTML örnekleri çalıştırılmaz)
* Kod kopyalama özelliği
* Sohbet geçmişi yönetimi
* Kullanıcı hafızası: kaydedilen bilgiler her istekte modele sistem mesajı olarak gönderilir
* Dosya listesi (şimdilik yalnızca dosya adı ve boyutu tutulur, içerik modele gönderilmez)
* Model seçimi
* Temperature ve context length ayarları
* Responsive arayüz
* `localStorage` ile kalıcı veri yönetimi

## Kullanılan Teknolojiler

### HTML5

Uygulamanın temel sayfa yapısı ve arayüz bileşenleri HTML5 ile oluşturulmuştur.

### CSS3

Arayüz tasarımı, responsive yapı, renkler, tipografi ve terminal teması CSS3 kullanılarak hazırlanmıştır.

### Vanilla JavaScript

Uygulamanın tüm etkileşimleri ve çalışma mantığı herhangi bir frontend framework'ü kullanılmadan JavaScript ile geliştirilmiştir.

Kod yapısı ES6 Modules kullanılarak modüler şekilde ayrılmıştır.

```text
js/
├── state.js
├── ollama.js
├── chat.js
└── views.js
```

### Ollama

Yerel yapay zeka modellerinin çalıştırılması ve uygulamayla iletişim kurulması için Ollama API kullanılmıştır.

Varsayılan API adresi:

```text
http://127.0.0.1:11434
```

### LocalStorage

Sohbet geçmişi, hafıza ve kullanıcı ayarlarının tarayıcı içerisinde kalıcı olarak saklanması için `localStorage` kullanılmıştır.

## Proje Yapısı

```text
omer-ai-terminal/
│
├── index.html
├── style.css
├── script.js
│
├── js/
│   ├── state.js
│   ├── ollama.js
│   ├── chat.js
│   └── views.js
│
├── assets/
│
└── README.md
```

## Çalıştırma

Öncelikle Ollama'nın kurulu olması ve en az bir modelin indirilmiş olması gerekir.

Örneğin:

```bash
ollama pull llama3.1
```

Ollama'yı başlatmak için:

**Windows:**

```powershell
$env:OLLAMA_ORIGINS="http://localhost:8000"
ollama serve
```

**macOS / Linux:**

```bash
OLLAMA_ORIGINS="http://localhost:8000" ollama serve
```

Daha sonra proje klasöründe yerel HTTP sunucusu başlatılabilir:

```bash
python -m http.server 8000
```

Uygulama:

```text
http://localhost:8000
```

adresinden açılabilir.

## Windows'ta Tek Tıkla Çalıştırma

`core-agent-baslat.bat` dosyası Ollama yanıt vermiyorsa Ollama uygulamasını başlatır, `sunucu.py` ile penceresiz bir yerel sunucu açar (yalnızca `127.0.0.1:8000`) ve tarayıcıda uygulamayı açar. Masaüstüne bu dosyaya bir kısayol koyup simge olarak `core-agent.ico` seçilebilir.

Ollama, `localhost` adreslerinden gelen isteklere varsayılan olarak izin verdiği için `OLLAMA_ORIGINS` ayarlamak gerekmez.

## Klavye Kısayolları

| Kısayol         | İşlev             |
| --------------- | ----------------- |
| `ENTER`         | Mesaj gönderme    |
| `SHIFT + ENTER` | Yeni satır        |
| `CTRL + K`      | Yeni sohbet       |
| `CTRL + L`      | Sohbeti temizleme |

## Lisans

Bu proje kişisel kullanım ve geliştirme amacıyla hazırlanmıştır.
