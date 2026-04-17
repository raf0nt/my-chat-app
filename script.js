let currentUserDisplayName = "";
let currentUserRole = "chatter";

// --- SIGN UP ---
async function signUp() {
  const username = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (username.includes(" ") || username === "") {
    alert("Username cannot have spaces!"); return;
  }

  // Check if you are the admin
  let role = "chatter";
  if (email === "gimproteach@gmail.com" || email === "rafantllca@gmail.com") {
    role = "admin";
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "users", userCredential.user.uid), {
      username: username,
      email: email,
      role: role
    });
    alert("Account created!");
  } catch (error) { alert(error.message); }
}

// --- LOGIN ---
async function login() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));

    if (userDoc.exists()) {
      currentUserDisplayName = userDoc.data().username;
      currentUserRole = userDoc.data().role;
    }

    if (currentUserRole === "blocked") {
      alert("You are blocked from this chat.");
      auth.signOut();
      return;
    }

    document.getElementById('auth-container').style.display = 'none';
    document.getElementById('chat-container').style.display = 'block';

    // System message: Online
    sendSystemMessage(`${currentUserDisplayName} is online!`);
    loadMessages();
  } catch (error) { alert(error.message); }
}

// --- LOGOUT ---
async function logout() {
  await sendSystemMessage(`${currentUserDisplayName} logged off.`);
  await auth.signOut();
  location.reload(); // Refresh the page to go back to login
}

// --- SYSTEM MESSAGES ---
async function sendSystemMessage(text) {
  await addDoc(collection(db, "messages"), {
    text: text,
    timestamp: serverTimestamp(),
    user: "SYSTEM",
    isSystem: true
  });
}

// --- SEND MESSAGE ---
async function sendMessage() {
  const input = document.getElementById('message-input');
  if (currentUserRole === "viewer") { alert("Viewers can't chat!"); return; }

  if (input.value.trim() !== "") {
    await addDoc(collection(db, "messages"), {
      text: input.value,
      timestamp: serverTimestamp(),
      user: currentUserDisplayName,
      role: currentUserRole,
      isSystem: false
    });
    input.value = "";
  }
}

// --- LOAD MESSAGES ---
function loadMessages() {
  const q = query(collection(db, "messages"), orderBy("timestamp", "asc"));
  onSnapshot(q, (snapshot) => {
    const chatBox = document.getElementById('chat-box');
    chatBox.innerHTML = ""; 
    snapshot.forEach((msgDoc) => {
      const data = msgDoc.data();
      const msgDiv = document.createElement('div');

      if (data.isSystem) {
        // Gray italic text for system messages
        msgDiv.innerHTML = `<i style="color: gray;">${data.text}</i>`;
      } else {
        // Red for users, Dark Blue for Admin
        let nameColor = (data.role === "admin") ? "darkblue" : "red";
        msgDiv.innerHTML = `<span style="color:${nameColor}; font-weight:bold;">${data.user}:</span> ${data.text}`;
      }
      chatBox.appendChild(msgDiv);
    });
    chatBox.scrollTop = chatBox.scrollHeight;
  });
}