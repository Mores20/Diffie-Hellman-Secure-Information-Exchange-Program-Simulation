import { useState } from "react";
import CryptoJS from "crypto-js";
import "./App.css";

const p = 199;
const g = 127;

const modExp = (base, exp, mod) => {
  let result = 1;
  base %= mod;
  while (exp > 0) {
    if (exp % 2 === 1) result = (result * base) % mod;
    exp = Math.floor(exp / 2);
    base = (base * base) % mod;
  }
  return result;
};

const transformKey = (sharedKey) => {
  const k = sharedKey.toString();
  let pattern = "";

  if (k.length === 1) pattern = (k + "C").repeat(8);
  else if (k.length === 2) pattern = (k + "DD").repeat(4);
  else if (k.length === 3) pattern = (k + "F").repeat(5);

  return pattern.substring(0, 16);
};

const chunkMessage = (msg) => {
  let chunks = [];

  for (let i = 0; i < msg.length; i += 16) {
    let chunk = msg.substring(i, i + 16);

    if (chunk.length < 16) {
      chunk = chunk.padEnd(16, "@");
    }

    const hex = Array.from(chunk)
      .map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))
      .join(" ");

    chunks.push({ text: chunk, hex });
  }

  return chunks;
};

// Encrypt
const encryptMessage = (message, key) => {
  const chunks = chunkMessage(message);

  return chunks.map((c) =>
    CryptoJS.AES.encrypt(c.text, CryptoJS.enc.Utf8.parse(key), {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.NoPadding,
    }).toString()
  );
};

const decryptMessage = (chunks, key, originalLength) => {
  const full = chunks
    .map((part) => {
      const bytes = CryptoJS.AES.decrypt(part, CryptoJS.enc.Utf8.parse(key), {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.NoPadding,
      });
      return bytes.toString(CryptoJS.enc.Utf8);
    })
    .join("");

  return full.substring(0, originalLength);
};

export default function App() {
  const [aPriv, setAPriv] = useState("");
  const [bPriv, setBPriv] = useState("");

  const [aPub, setAPub] = useState("");
  const [bPub, setBPub] = useState("");

  const [shared, setShared] = useState("");
  const [aesKey, setAesKey] = useState("");

  const [message, setMessage] = useState("");
  const [chunks, setChunks] = useState([]);

  const [encryptedChunks, setEncryptedChunks] = useState([]);
  const [decrypted, setDecrypted] = useState("");
  const [originalLength, setOriginalLength] = useState(0);

  const [sending, setSending] = useState(false);

  const generate = () => {
    const A = modExp(g, parseInt(aPriv), p);
    const B = modExp(g, parseInt(bPriv), p);

    setAPub(A);
    setBPub(B);

    const sharedKey = modExp(B, parseInt(aPriv), p);
    setShared(sharedKey);

    const key = transformKey(sharedKey);
    setAesKey(key);
  };

  const handleEncrypt = () => {
    setOriginalLength(message.length);
    
    const c = chunkMessage(message);
    setChunks(c);

    const enc = encryptMessage(message, aesKey);
    setEncryptedChunks(enc);

    setSending(true);
    setTimeout(() => setSending(false), 2000);
  };

  const handleDecrypt = () => {
  const dec = decryptMessage(encryptedChunks, aesKey, originalLength);
  setDecrypted(dec);
};

  return (
    <div className="container">
      <h1>Secure Exchange Simulator</h1>

      <div className="grid">
        <div className="card">
          <h2>User A (Sender)</h2>
          <input placeholder="Private Key" onChange={(e) => setAPriv(e.target.value)} />
          <p>Public: {aPub}</p>

          <textarea
            placeholder="Enter message..."
            onChange={(e) => setMessage(e.target.value)}
          />

          <button onClick={handleEncrypt}>Encrypt & Send ➡</button>
        </div>

        <div className="middle">
          {sending && <div className="arrow">➡➡➡</div>}
        </div>

        <div className="card">
          <h2>User B (Receiver)</h2>
          <input placeholder="Private Key" onChange={(e) => setBPriv(e.target.value)} />
          <p>Public: {bPub}</p>

          <button onClick={handleDecrypt}>⬅ Decrypt</button>

          <textarea value={decrypted} readOnly />
        </div>
      </div>

      <button className="generate" onClick={generate}>
        Generate Keys
      </button>

      <div className="info">
        <p>Shared Key: {shared}</p>
        <p>AES Key: {aesKey}</p>
      </div>

      <div className="chunks">
        <h3>Message Chunking</h3>
        {chunks.map((c, i) => (
          <div key={i} className="chunk">
            <b>Sub-message {i + 1}:</b>
            <p>{c.text}</p>
            <p className="hex">{c.hex}</p>
          </div>
        ))}
      </div>

      <div className="chunks">
        <h3>Encrypted Chunks</h3>
        {encryptedChunks.map((c, i) => (
          <div key={i} className="chunk">
            <b>Block {i + 1}:</b>
            <p className="hex">{c}</p>
          </div>
        ))}
      </div>
    </div>
  );
} 