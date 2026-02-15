const PASSWORD = "housou"; // ←好きに変更OK

try{
  localStorage.setItem("_test","ok");
  localStorage.removeItem("_test");
}catch(e){
  alert("この端末では保存機能が制限されています");
}

let editingDate = null;
let lastSavedDate = null;

console.log("script.js 読み込み成功");

function getTodayString(){
  const now = new Date();

  const y = now.getFullYear();
  const m = String(now.getMonth()+1).padStart(2,"0");
  const d = String(now.getDate()).padStart(2,"0");

  return `${y}-${m}-${d}`;
}

// Enterキーでログイン
function handleLoginKey(event){
  if(event.key === "Enter"){
    login();
  }
}

// ===== 古いデータ削除（15日）=====
function cleanupOldData(){

  let data = JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  const today = new Date();

  Object.keys(data).forEach(date => {

    const savedDate = new Date(date);
    const diffDays = (today - savedDate) / (1000*60*60*24);

    if(diffDays > 15){
      delete data[date];
    }

  });

  localStorage.setItem("broadcastSongs", JSON.stringify(data));
}

// ===== アーティスト候補生成 =====
function updateArtistList(){

  const data = JSON.parse(localStorage.getItem("broadcastSongs")) || {};
  const artists = new Set();

  Object.values(data).forEach(day=>{
    day.forEach(song=>{
      if(song && song.artist){
        artists.add(song.artist);
      }
    });
  });

  const list = document.getElementById("artistList");
  list.innerHTML="";

  artists.forEach(name=>{
    const option=document.createElement("option");
    option.value=name;
    list.appendChild(option);
  });
}


// ===== ログイン =====
function login(){

  const pass = document.getElementById("password").value;

  if(pass === PASSWORD){

    document.getElementById("loginArea").style.display="none";
    document.getElementById("mainArea").style.display="block";

    try{
      setToday();
      cleanupOldData();
      updateArtistList();
      showHistory();
      showTodaySongs();

    }catch(e){
      console.log("初期化エラー:",e);
    }

  }else{
    document.getElementById("loginMsg").textContent =
      "パスワードが違います";
  }
}

// ===== 今日の日付表示 =====
function setToday(){

  function updateClock(){

    const now = new Date();

    const week = ["日","月","火","水","木","金","土"];

    const text =
      now.getFullYear() + "年" +
      (now.getMonth()+1) + "月" +
      now.getDate() + "日（" +
      week[now.getDay()] + "） " +
      now.toLocaleTimeString();

    document.getElementById("datetime").textContent = text;
  }

  updateClock();
  setInterval(updateClock,1000);
}


// ===== 保存 =====
function saveSongs() {

// 新規保存のときだけ重複チェック
if(!editingDate){
  if(!confirmRecentSongs()){
    return;
  }
}


const today =
  editingDate ||
  getTodayString();


  const songs = [];

  for (let i = 1; i <= 5; i++) {

    const artist = document.getElementById("artist"+i).value;
    const title = document.getElementById("title"+i).value;

    if (artist || title) {
    const request =
      document.getElementById("request"+i).checked;
    
    songs.push({
      artist: artist,
      title: title,
      request: request
    });

    } else {
      songs.push(null);
    }
  }

  let data = JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  data[today] = songs;

  localStorage.setItem("broadcastSongs", JSON.stringify(data));

showHistory();
showToast("✔ 編集を完了しました");
clearInputs();
showTodaySongs();


// 編集モード解除
editingDate = null;
const editLabel = document.getElementById("editingDate");
if(editLabel) editLabel.textContent = "";

document.getElementById("saveBtn").textContent = "保存";
lastSavedDate = today;

closeEditor();
document.activeElement.blur();
}


/* ========= 表示関連 ========= */

function formatSong(song){
  if(!song) return "";

  const req = song.request
    ? `<div class="request-tag">リクエスト</div>`
    : "";

  return `
    ${req}
    <div class="song-title">${song.title}</div>
    <div class="song-artist">${song.artist}</div>
  `;
}


function isDuplicate(target, allSongsFlat){

  if(!target || target.request) return false;

  let count = 0;

  allSongsFlat.forEach(song=>{
    if(
      song &&
      !song.request &&
      song.title === target.title &&
      song.artist === target.artist
    ){
      count++;
    }
  });

  return count > 1;
}


function createSongCell(song, allSongsFlat){

  if(!song) return "<td></td>";

  const duplicate =
    isDuplicate(song, allSongsFlat) ? "duplicate" : "";

  return `
    <td class="${duplicate}">
      ${formatSong(song)}
    </td>
  `;
}


function showHistory(){

  const table = document.getElementById("historyTable");
  table.innerHTML = "";

const searchBox = document.getElementById("search");

const keyword =
  searchBox ? searchBox.value.toLowerCase() : "";


  const data =
    JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  const allSongsFlat = [];

  Object.values(data).forEach(day=>{
    day.forEach(song=>{
      if(song) allSongsFlat.push(song);
    });
  });

  Object.keys(data).sort().forEach(date => {

    const songs = data[date];

    if(keyword){
      const match = songs.some(song=>{
        if(!song) return false;
        return (
          song.title.toLowerCase().includes(keyword) ||
          song.artist.toLowerCase().includes(keyword)
        );
      });
      if(!match) return;
    }

    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${date}</td>
      ${createSongCell(songs[0],allSongsFlat)}
      ${createSongCell(songs[1],allSongsFlat)}
      ${createSongCell(songs[2],allSongsFlat)}
      ${createSongCell(songs[3],allSongsFlat)}
      ${createSongCell(songs[4],allSongsFlat)}
      <td class="action-col">
        <button onclick="editData('${date}')">編集</button>
        <button onclick="deleteData('${date}')">削除</button>
      </td>
    `;
    if(date === lastSavedDate){
      tr.classList.add("saved-highlight");
    }

    table.appendChild(tr);
  });
}

function showTodaySongs(){

  const box = document.getElementById("todaySongs");
  if(!box) return;

  const today =
    getTodayString();

  const data =
    JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  const songs = data[today];

  if(!songs){
    box.innerHTML = "今日はまだ登録されていません";
    return;
  }

  box.innerHTML="";

  songs.forEach((song,index)=>{
    if(!song) return;

    const div=document.createElement("div");
    div.className="today-item";

    div.innerHTML = `
      <strong>${index+1}. ${song.title}</strong><br>
      <span style="font-size:0.9em;color:#555;">
        ${song.artist}
      </span>
    `;

    box.appendChild(div);
  });
}

// ===== 2週間以内チェック =====
function confirmRecentSongs(){

  const data =
    JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  const todayStr = getTodayString();

  let recentSongs = [];

  Object.keys(data).forEach(date => {

    if(date === todayStr) return;

    data[date].forEach(song=>{
      if(song){
        recentSongs.push(
          song.title.toLowerCase()
        );
      }
    });
  });

  for(let i=1;i<=5;i++){

    const title =
      document.getElementById("title"+i).value
        .toLowerCase();

    if(title && recentSongs.includes(title)){
      return confirm(
        "この曲は2週間以内に流れています。本当に流しますか？"
      );
    }
  }

  return true;
}


function showToast(message="✓ 保存しました"){

  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(()=>{
    toast.classList.remove("show");
  },2000);
}



// エラーが出てもログインだけは動かす
window.addEventListener("error", e => {
  console.log("JS Error:", e.message);
});


function deleteData(date){

  if(!confirm(date + " を削除しますか？")) return;

  let data =
    JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  delete data[date];

  localStorage.setItem(
    "broadcastSongs",
    JSON.stringify(data)
  );

showHistory();
showTodaySongs(); // ←追加
}

// ===== 編集 =====
function editData(date){

  const data =
    JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  const songs = data[date];

  if(!songs) return;

  for(let i=1;i<=5;i++){

    const song = songs[i-1];

    const titleInput =
      document.getElementById("title"+i);

    const artistInput =
      document.getElementById("artist"+i);

    const requestInput =
      document.getElementById("request"+i);

    if(song){
      titleInput.value = song.title || "";
      artistInput.value = song.artist || "";
      requestInput.checked = !!song.request;
    }else{
      titleInput.value = "";
      artistInput.value = "";
      requestInput.checked = false;
    }
  }

editingDate = date;

document.getElementById("editingDate").textContent =
  "📅 編集中：" + date;

  alert(date + " の内容を編集できます。編集・入力が完了したら保存を押してください。");

document.getElementById("saveBtn").textContent = "更新";
openEditor();

}

function clearInputs(){

  for(let i=1;i<=5;i++){
    document.getElementById("title"+i).value="";
    document.getElementById("artist"+i).value="";
    document.getElementById("request"+i).checked=false;
  }
}

function confirmClear(){

  if(confirm("入力内容をすべてクリアしますか？")){
    clearInputs();

    editingDate = null;

    const editLabel =
      document.getElementById("editingDate");

    if(editLabel) editLabel.textContent="";

    document.getElementById("saveBtn").textContent="保存";
  }
}

function editToday(){

  const today = getTodayString();

  const data =
    JSON.parse(localStorage.getItem("broadcastSongs")) || {};

  if(!data[today]){
    alert("今日はまだ登録されていません");
    return;
  }

  editData(today);

  window.scrollTo({
    top: document.getElementById("editingDate").offsetTop - 80,
    behavior:"smooth"
  });


}

function openEditor(){
  document.getElementById("editorModal")
    .classList.add("show");
}

function closeEditor(){
  document.getElementById("editorModal")
    .classList.remove("show");
}

function newEntry(){
  clearInputs();
  editingDate=null;
  openEditor();
}

document.getElementById("editorModal")
.addEventListener("click",e=>{
  if(e.target.id==="editorModal"){
    closeEditor();
  }
});

