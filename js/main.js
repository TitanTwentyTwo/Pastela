// main.js — site-wide state, storage helpers, and page renderers
const STORAGE_KEYS = {
    CART: "pe_cart",
    BOARDS: "pe_boards",
    FRIENDS: "pe_friends",
    MESSAGES: "pe_messages" // { friendId: [{type:'text'|'product', text?, productId?, ts}] }
  };
  
  // -------- Storage utilities --------
  const store = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
      catch(e) { return fallback; }
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  };
  
  // -------- Cart --------
  function getCart(){ return store.get(STORAGE_KEYS.CART, []); }
  function setCart(c){ store.set(STORAGE_KEYS.CART, c); updateCartBadge(); }
  function addToCart(id){
    const c = getCart();
    const idx = c.findIndex(x=>x.id===id);
    if(idx>-1){ c[idx].qty += 1; }
    else { c.push({id, qty:1}); }
    setCart(c);
    toast("Added to cart.");
  }
  function removeFromCart(id){
    let c = getCart().filter(x=>x.id!==id);
    setCart(c);
  }
  
  function cartCount(){
    return getCart().reduce((sum,i)=>sum+i.qty,0);
  }
  
  function updateCartBadge(){
    const el = document.querySelector("[data-cart-badge]");
    if(el){ el.textContent = cartCount(); el.style.display = cartCount()>0?"inline-flex":"none"; }
  }
  
  // -------- Moodboards --------
  function getBoards(){ return store.get(STORAGE_KEYS.BOARDS, []); } // [{id, name, items:[productId,...]}]
  function setBoards(b){ store.set(STORAGE_KEYS.BOARDS,b); }
  function createBoard(name){
    const id = "b_"+Math.random().toString(36).slice(2,8);
    const boards = getBoards();
    boards.push({id, name, items:[]});
    setBoards(boards);
    return id;
  }
  function addToBoard(boardId, productId){
    const boards = getBoards();
    const b = boards.find(x=>x.id===boardId);
    if(!b) return;
    if(!b.items.includes(productId)) b.items.push(productId);
    setBoards(boards);
    toast("Saved to moodboard.");
  }
  function removeFromBoard(boardId, productId){
    const boards = getBoards();
    const b = boards.find(x=>x.id===boardId);
    if(!b) return;
    b.items = b.items.filter(id=>id!==productId);
    setBoards(boards);
  }
  
  // -------- Friends & DMs --------
  function getFriends(){ return store.get(STORAGE_KEYS.FRIENDS, []); } // [{id, name}]
  function setFriends(f){ store.set(STORAGE_KEYS.FRIENDS, f); }
  function addFriend(name){
    const id = "f_"+Math.random().toString(36).slice(2,8);
    const f = getFriends();
    f.push({id, name});
    setFriends(f);
    toast("Friend added.");
    return id;
  }
  function removeFriend(id){
    const f = getFriends().filter(x=>x.id!==id);
    setFriends(f);
    const messages = store.get(STORAGE_KEYS.MESSAGES, {});
    delete messages[id];
    store.set(STORAGE_KEYS.MESSAGES, messages);
  }
  
  function getMessages(friendId){
    const all = store.get(STORAGE_KEYS.MESSAGES, {});
    return all[friendId] ?? [];
  }
  function setMessages(friendId, msgs){
    const all = store.get(STORAGE_KEYS.MESSAGES, {});
    all[friendId] = msgs;
    store.set(STORAGE_KEYS.MESSAGES, all);
  }
  function sendText(friendId, text){
    const msgs = getMessages(friendId);
    msgs.push({type:"text", text, ts: Date.now()});
    setMessages(friendId, msgs);
  }
  function sendProduct(friendId, productId){
    const msgs = getMessages(friendId);
    msgs.push({type:"product", productId, ts: Date.now()});
    setMessages(friendId, msgs);
  }
  
  // -------- Helpers --------
  function $(sel, root=document){ return root.querySelector(sel); }
  function $all(sel, root=document){ return Array.from(root.querySelectorAll(sel)); }
  function formatPrice(n){ return "₹" + (n*83/1).toFixed(0); } // simple INR-ish demo formatting
  function getProductById(id){ return PRODUCTS.find(p=>p.id===id); }
  function getQueryParam(name){ return new URLSearchParams(location.search).get(name); }
  
  function toast(msg){
    let t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(()=>t.classList.add("show"),10);
    setTimeout(()=>{ t.classList.remove("show"); setTimeout(()=>t.remove(),200); }, 2000);
  }
  
  // -------- Page initializers --------
  document.addEventListener("DOMContentLoaded", () => {
    updateCartBadge();
    const page = document.body.dataset.page;
    if(page==="home") initHome();
    if(page==="product") initProduct();
    if(page==="cart") initCart();
    if(page==="boards") initBoards();
    if(page==="dm") initDM();
  });
  
  // ------ Home (masonry grid) ------
  function initHome(){
    const grid = $("#product-grid");
    if(!grid) return;
    PRODUCTS.forEach(p=>{
      const a = document.createElement("a");
      a.href = `product.html?id=${encodeURIComponent(p.id)}`;
      a.className = "card";
      a.innerHTML = `
        <div class="card-media">
          <img src="${p.images[0]}" alt="${p.name}" loading="lazy">
          <span class="price-badge">${formatPrice(p.price)}</span>
        </div>
        <div class="card-info">
          <h3>${p.name}</h3>
        </div>
      `;
      grid.appendChild(a);
    });
  }
  
  // ------ Product page ------
  function initProduct(){
    const pid = getQueryParam("id");
    const p = getProductById(pid);
    if(!p){ $("#product-wrap").innerHTML = "<p>Product not found.</p>"; return; }
  
    $("#p-name").textContent = p.name;
    $("#p-price").textContent = formatPrice(p.price);
    $("#p-desc").textContent = p.description;
  
    const gallery = $("#p-gallery");
    p.images.forEach(src=>{
      const img = document.createElement("img");
      img.src = src; img.alt = p.name;
      gallery.appendChild(img);
    });
  
    $("#btn-add-cart").addEventListener("click", ()=> addToCart(p.id));
  
    // Moodboard selector
    const select = $("#board-select");
    const boards = getBoards();
    boards.forEach(b=>{
      const opt = document.createElement("option");
      opt.value = b.id; opt.textContent = b.name;
      select.appendChild(opt);
    });
    $("#btn-add-board").addEventListener("click", ()=>{
      const val = select.value;
      if(val==="__new__"){
        const name = prompt("New moodboard name:");
        if(name){ const id = createBoard(name); addToBoard(id, p.id); }
      }else{
        addToBoard(val, p.id);
      }
    });
  
    // DM selector
    const fsel = $("#friend-select");
    getFriends().forEach(fr=>{
      const opt = document.createElement("option");
      opt.value = fr.id; opt.textContent = fr.name;
      fsel.appendChild(opt);
    });
    $("#btn-send-dm").addEventListener("click", ()=>{
      const val = fsel.value;
      if(val==="__new__"){
        const name = prompt("Friend name:");
        if(name){ const id = addFriend(name); sendProduct(id, p.id); }
      }else{
        sendProduct(val, p.id);
      }
      toast("Sent via DM.");
    });
  }
  
  // ------ Cart page ------
  function initCart(){
    const list = $("#cart-list");
    const totalEl = $("#cart-total");
    function render(){
      list.innerHTML = "";
      let total = 0;
      getCart().forEach(item=>{
        const p = getProductById(item.id);
        const li = document.createElement("div");
        li.className = "cart-item";
        const sub = p.price*item.qty;
        total += sub;
        li.innerHTML = `
          <img src="${p.images[0]}" alt="${p.name}">
          <div class="ci-info">
            <h4>${p.name}</h4>
            <div class="ci-meta">
              <span>Qty: ${item.qty}</span>
              <span>${formatPrice(sub)}</span>
            </div>
            <button class="btn subtle" data-remove>Remove</button>
          </div>
        `;
        li.querySelector("[data-remove]").addEventListener("click", ()=>{
          removeFromCart(p.id); render();
        });
        list.appendChild(li);
      });
      totalEl.textContent = formatPrice(total);
    }
    render();
  
    $("#btn-checkout").addEventListener("click", ()=>{
      if(getCart().length===0){ toast("Your cart is empty."); return; }
      if(confirm("Simulate checkout?")){
        setCart([]);
        alert("Order confirmed! 🎉 (simulation)");
        location.href = "index.html";
      }
    });
  }
  
  // ------ Moodboards page ------
  function initBoards(){
    const list = $("#board-list");
    const view = $("#board-view");
    const createBtn = $("#btn-create-board");
  
    function renderList(){
      list.innerHTML="";
      getBoards().forEach(b=>{
        const li = document.createElement("button");
        li.className = "board-chip";
        li.textContent = b.name;
        li.addEventListener("click", ()=> renderBoard(b.id));
        list.appendChild(li);
      });
    }
  
    function renderBoard(boardId){
      const b = getBoards().find(x=>x.id===boardId);
      if(!b){ view.innerHTML="<p>Select or create a board.</p>"; return; }
      view.innerHTML = `
        <div class="board-header">
          <h3>${b.name}</h3>
          <div class="row">
            <button class="btn subtle" id="btn-rename">Rename</button>
            <button class="btn danger" id="btn-delete">Delete</button>
          </div>
        </div>
        <div class="masonry" id="board-grid"></div>
      `;
      const grid = $("#board-grid");
      b.items.forEach(id=>{
        const p = getProductById(id);
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="card-media">
            <img src="${p.images[0]}" alt="${p.name}">
            <button class="icon remove" title="Remove" data-remove>&times;</button>
          </div>
          <div class="card-info"><h4>${p.name}</h4></div>
        `;
        card.querySelector("[data-remove]").addEventListener("click", ()=>{
          removeFromBoard(b.id, p.id); renderBoard(b.id);
        });
        grid.appendChild(card);
      });
  
      $("#btn-rename").addEventListener("click", ()=>{
        const name = prompt("New board name:", b.name);
        if(name){
          const boards = getBoards();
          const bb = boards.find(x=>x.id===b.id);
          bb.name = name;
          setBoards(boards);
          renderList(); renderBoard(b.id);
        }
      });
      $("#btn-delete").addEventListener("click", ()=>{
        if(confirm("Delete this board?")){
          const boards = getBoards().filter(x=>x.id!==b.id);
          setBoards(boards);
          view.innerHTML="<p>Board deleted.</p>";
          renderList();
        }
      });
    }
  
    createBtn.addEventListener("click", ()=>{
      const name = prompt("Board name:");
      if(name){ const id = createBoard(name); renderList(); renderBoard(id); }
    });
  
    renderList();
  }
  
  // ------ DM page ------
  function initDM(){
    const friendList = $("#friend-list");
    const chat = $("#chat");
    const input = $("#chat-input");
    const sendBtn = $("#btn-send");
    const addFriendBtn = $("#btn-add-friend");
    let currentFriendId = null;
  
    function renderFriends(){
      friendList.innerHTML = "";
      getFriends().forEach(fr=>{
        const btn = document.createElement("button");
        btn.className = "friend-item";
        btn.textContent = fr.name;
        btn.addEventListener("click", ()=> openThread(fr.id));
        friendList.appendChild(btn);
      });
    }
  
    function openThread(friendId){
      currentFriendId = friendId;
      renderChat();
    }
  
    function renderChat(){
      chat.innerHTML = "";
      if(!currentFriendId){
        chat.innerHTML = "<div class='muted'>Select a friend to start chatting.</div>";
        return;
      }
      const msgs = getMessages(currentFriendId);
      msgs.forEach(m=>{
        const bubble = document.createElement("div");
        bubble.className = "bubble you";
        if(m.type==="text"){
          bubble.textContent = m.text;
        } else if(m.type==="product"){
          const p = getProductById(m.productId);
          bubble.innerHTML = `
            <div class="bubble-product">
              <img src="${p.images[0]}" alt="${p.name}">
              <div>
                <div class="title">${p.name}</div>
                <div class="price">${formatPrice(p.price)}</div>
                <a class="link" href="product.html?id=${encodeURIComponent(p.id)}">View</a>
              </div>
            </div>`;
        }
        chat.appendChild(bubble);
      });
      chat.scrollTop = chat.scrollHeight;
    }
  
    sendBtn.addEventListener("click", ()=>{
      if(!currentFriendId){ alert("Pick a friend first."); return; }
      const val = input.value.trim();
      if(!val) return;
      sendText(currentFriendId, val);
      input.value = "";
      renderChat();
    });
  
    input.addEventListener("keypress",(e)=>{
      if(e.key==="Enter"){ e.preventDefault(); sendBtn.click(); }
    });
  
    addFriendBtn.addEventListener("click", ()=>{
      const name = prompt("Friend name:");
      if(name){
        const id = addFriend(name);
        renderFriends();
        // auto-open new friend thread
        currentFriendId = id;
        renderChat();
      }
    });
  
    renderFriends();
  }
  
  // -------- Small enhancements --------
  window.addEventListener("load", ()=>{
    // Animate cards on load
    $all(".card").forEach((el,i)=>{
      el.style.animationDelay = (i*30)+"ms";
    });
  });
  