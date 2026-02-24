// app.js (version nettoyée + gestion public/private + admin)
import { auth, provider, db, SESSIONS_COLLECTION } from "./firebase.js";
import {
  doc, setDoc, updateDoc, onSnapshot, getDoc, serverTimestamp,
  collection, getDocs, addDoc, query, where, orderBy, arrayUnion, increment, documentId
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";


import {
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, sendEmailVerification, updateProfile
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

/* ---------- Elements ---------- */
const searchInput = document.getElementById("searchCampaignInput");
const sessionsContainer = document.getElementById("sessions");
//const btnHistorique = document.getElementById("historique");
const campaignTitle = document.getElementById("campaignTitle");
const profileEditionLink = document.getElementById("profileEdition");
const menuUserAvatar = document.getElementById("menuUserAvatar");

const btnFilterAll = document.getElementById("filterAll");
const btnFilterCoran = document.getElementById("filterCoran");
const btnFilterZikr = document.getElementById("filterZikr");
//const btnFilterMine = document.getElementById("filterMine");
const btnGroupes = document.getElementById("groupe");

const groupMembersCache = new Map(); 
// groupId -> [{uid, pseudo, email, role}]
const groupSessionsCache = new Map();
const allTabs = [
  btnFilterAll,
  btnFilterCoran,
  btnFilterZikr,
  // btnFilterMine,
  // btnHistorique,
  btnGroupes
];



const UTILITAIRE_DATA = {
  prieres: [
    {
      title: "Invocation de clôture",
      description: "Doua à réciter en fin d’assemblée.",
      content: `
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.
        Allahumma la sahla illa ma ja‘altahu sahla,
        wa anta taj‘alu al-hazna idha shi’ta sahla.

      `
    },
    {
      title: "Doua de fin de lecture",
      description: "Invocation après lecture du Coran.",
      content: "assets/pdf/doua-fin-coran.pdf"
    }
    ,
    {
      title: "Seydil Hadji Omar TALL (RTA)",
      description: "Doua de fin de lecture.",
      content: "Bientôt ICI"
    },
    {
      title: "Seydil Hadji Malick SY (RTA)",
      description: "Doua de fin de lecture.",
      content: "Bientôt ICI"
    },
    {
      title: "Seydil Hadji Ibrahima NIASS (RTA)",
      description: "Doua de fin de lecture.",
      content: "Bientôt ICI"
    },
    {
      title: "Serigne Touba(RTA)",
      description: "Doua de fin de lecture.",
      content: "Bientôt ICI"
    }
  ],

  coran: [
    {
      title: "Juz Amma",
      description: "Dernière partie du Coran (Juz 30).",
      content: "Bientôt"
    },
    {
      title: "Juz Tabarak",
      description: "Partie 29 du Coran.",
      content: "Bientôt"
    }
  ],

  zikr: [
    {
      title: "Zikr du matin",
      description: "Formules à réciter après Fajr.",
      content: `
        SubhanAllah (33 fois)
        Alhamdulillah (33 fois)
        Allahu Akbar (34 fois)
      `
    },
    {
      title: "Zikr du soir",
      description: "Protection et rappel d’Allah.",
      content: `
        SubhanAllah (33 fois)
        Alhamdulillah (33 fois)
        Allahu Akbar (34 fois)
      `
    }
  ]
};

const PUBLICITE_DATA = {
  projets: [
    {
      title: "ZAWIYA SEYDINA CHEIKH DE PARIS",
      description: "Soutenez le projet d'acquisition de la future Zawiya Seydina Cheikh De Paris",
      link: "https://www.helloasso.com/associations/association-socioculturelle-cheikh-seydi-hadji-malick-sy-la-zawiya/formulaires/1",
      cta: "Faire un don",
      image: "/assets/pub/projetZawiyaParis.jpg"
    },
    {
      title: "ESPACE POUR MUTUALITÉ ET LA DIVERSITÉ",
      description: "Soutenez la ville de Tours pour son projet d'acquisition d'espace fraternel",
      link: "https://www.helloasso.com/associations/association-pour-la-mutualite-et-la-diversite-de-tours/collectes/projet-zawiya-a-tours",
      cta: "Faire un don",
      image: "/assets/pub/projetZawiyaTours.png"
    }
  ],

  ventes: [
    {
      title: "Livres Islamiques",
      description: "Sélection de livres via Amazon (affiliation).",
      link: "https://www.amazon.fr/s?k=coran",
      cta: "Voir les produits",
      image: "/assets/pub/livres.jpg"
    }
  ],

  partenaires: [
    {
      title: "Taptap Send",
      description: "Envoi d’argent sans frais vers l’Afrique.",
      image: "/assets/pub/taptap.jpg"
    },
    {
      title: "Western Union",
      description: "Transferts d’argent internationaux rapides.",
      image: "/assets/pub/western-union.jpg"
    },
    {
      title: "RIA",
      description: "Service de transfert d’argent sécurisé.",
      image: "/assets/pub/ria.jpg"
    }
  ]
};


const FORBIDDEN_WORDS = [
  // insultes générales
  "merde", "putain", "putin", "pute", "put", "con", "connard", "salope", "enculé",

  // haine / discriminations
  "juif", "sale juif", "antisémite",
  "pd", "pédé", "tapette", "homosexuel de merde", "homosexuel",
  "nègre", "bougnoule", "sale arabe",

  // violence / extrême
  "nazi", "hitler", "daech", "isis",

  // insultes religieuses
  "allah est", "islam de merde", "coran de merde",

  // autres
  "fuck", "shit", "bitch"
];



const el = {
  emailInput: document.getElementById('emailInput'),
  passwordInput: document.getElementById('passwordInput'),

  pseudoInput: document.getElementById('pseudoInput'),
  signupEmailInput: document.getElementById('signupEmailInput'),
  signupPasswordInput: document.getElementById('signupPasswordInput'),

  emailLoginBtn: document.getElementById('emailLoginBtn'),
  emailSignupBtn: document.getElementById('emailSignupBtn'),
  //googleLogin: document.getElementById('googleLogin'),
  forgotPassword: document.getElementById('forgotPassword'),
  //authPage: document.getElementById('authPage'),
  home: document.getElementById('home'),
  dashboard: document.getElementById('dashboard'),
  sessionView: document.getElementById('sessionView'),
  sessionTitle: document.getElementById('sessionTitle'),
  sessionMeta: document.getElementById('sessionMeta'),
  sessionsDiv: document.getElementById('sessions'),
  grid: document.getElementById('grid'),
  stats: document.getElementById('stats'),
  newSessionBtn: document.getElementById('newSessionBtn'),
  homeConnectBtn: document.getElementById('homeConnectBtn'),
  closeSessionBtn: document.getElementById('closeSessionBtn'),
  sessionModal: document.getElementById('sessionModal'),
  bottomActionBtn: document.getElementById('bottomActionBtn'),
  discussionSection: document.getElementById('discussionSection'),
  juzFeedback: document.getElementById('juzFeedback'),
  zikrView: document.getElementById('zikrView'),

};

let allVisibleSessions = []; // cache 
let currentFilter = "toutes";      // toutes | lectures | historique
let currentMainFilter = "all"; // all | coran | zikr | mine
let unsubscribeMessages = null;

const sessionView = document.getElementById('sessionView');







/* ---------- Initialization ---------- */




(async function init() {
  // by design: DO NOT auto-create default session or populate DB
  // only show sessions after login



  const menuDiscussion = document.getElementById("menuDiscussion");

  menuDiscussion.onclick = async (e) => {
    e.stopPropagation();

    // fermer le menu
    document.getElementById("sessionMenu").classList.add("hidden");
    document
      .getElementById("sessionMenuBtn")
      .setAttribute("aria-expanded", "false");

    await openDiscussionFromMenu();
  };


  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      showPage('home');
      el.sessionsDiv.innerHTML = '';
      hideBottomBar(); // 🔥 important
      return;
    }

    // 🔒 Email/password non vérifié
    if (
      user.providerData.some(p => p.providerId === 'password') &&
      !user.emailVerified
    ) {
      showModalFeedback('Veuillez vérifier votre email.', "info");
      await signOut(auth);
      hideBottomBar();
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);


    // 🔒 RGPD — consentement obligatoire
    if (!snap.exists() || snap.data().consentRGPD !== true) {
      openConsentModal(user, userRef);
      hideBottomBar();
      showPage('home');
      return;
    }


    /* =====================================================
       ✅ À PARTIR D’ICI → UTILISATEUR VRAIMENT AUTORISÉ
       ===================================================== */

    showPage('dashboard');
    showBottomBar();

    let pseudo = user.displayName;

    // 🟢 Google → pseudo auto
    if (!pseudo) {
      pseudo = generatePseudo();
      await updateProfile(user, { displayName: pseudo });
    }

    const userData = {
      uid: user.uid,
      pseudo,
      email: user.email,
      photoURL: user.photoURL || 'default.jpg',
      lastLogin: serverTimestamp()
    };

    if (!snap.exists()) {
      userData.createdAt = serverTimestamp();
      await setDoc(userRef, userData);
    } else {
      await setDoc(userRef, userData, { merge: true });
    }

    document.querySelector('#menuUserAvatar img').src =
      user.photoURL || 'default.jpg';

    await loadMyGroupsMap();
    await loadGroupsContext();
    await loadSessions();
  });

  menuUserAvatar?.addEventListener("click", (e) => {
    e.preventDefault();
    loadProfile();
    openProfileCodeModal();

  });




  //el.newSessionBtn?.addEventListener('click', () => openCreateSessionModal());

  el.newSessionBtn?.addEventListener('click', openCreateMainModal);



  function openCreateMainModal() {

    const modal = openModal(modalLayout({
      title: "Démarrer",

      body: `
        <div class="create-options">
  
          <button id="createCampaignBtn" class="btn btn-primary full">
            📘 Une nouvelle campagne
          </button>
  
          <button id="createGroupBtnModal" class="btn btn-success full">
            👥 Un nouveau groupe
          </button>
  
        </div>
      `,

      footer: `
        <button id="closeCreateMain" class="btn close-modal-btn">Annuler</button>
      `
    }));


    modal.querySelector("#createCampaignBtn").onclick = () => {
      closeModal(modal);
      openCreateSessionModal({ mode: "create" });
    };

    modal.querySelector("#createGroupBtnModal").onclick = () => {
      closeModal(modal);
      openCreateGroupModal();
    };
  }
  const menuBtn = document.getElementById('sessionMenuBtn');
  const menu = document.getElementById('sessionMenu');

  menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menuBtn.getAttribute('aria-expanded') === 'true';

    menuBtn.setAttribute('aria-expanded', String(!open));
    menu.classList.toggle('hidden', open);
  });

  // clic hors menu → fermer
  document.addEventListener('click', () => {
    menu.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
  });



  document.getElementById('menuDelete').onclick = () => {

    if (!requireAdmin(currentSession)) return;

    openConfirmModal({
      title: "Supprimer la campagne",
      message: "Cette action est définitive. Toutes les données de la campagne seront supprimées.",
      confirmText: "Supprimer",
      danger: true,
      onConfirm: async () => {
        await deleteDoc(
          doc(db, SESSIONS_COLLECTION, currentSessionId)
        );
        if (currentSession.groupId)
          groupSessionsCache.delete(currentSession.groupId);

        showModalFeedback("Campagne supprimée", "success");

        sessionView.hidden = true;
        await loadSessions();
      }
    });
  };

  const closeSessionBtn = document.getElementById("closeSessionBtn");

  closeSessionBtn.onclick = async () => {
    if (!requireAdmin(currentSession)) return;

    // 🔒 fermer le menu
    document.getElementById("sessionMenu").classList.add("hidden");
    document
      .getElementById("sessionMenuBtn")
      .setAttribute("aria-expanded", "false");

    // 🛑 DÉJÀ CLÔTURÉE
    if (currentSession.status === "closed") {
      showModalFeedback(
        "Cette campagne est déjà clôturée.",
        "info"
      );
      return;
    }

    // 🧿 ZIKR → toutes les formules terminées ?
    if (
      currentSession.typeCampagne === "zikr" &&
      !(await areAllZikrFormulasFinished(currentSessionId))
    ) {
      showModalFeedback(
        "Impossible de clôturer : toutes les formules de Zikr ne sont pas encore terminées",
        "info"
      );
      return;
    }

    // 📖 CORAN → tous les juz terminés ?
    if (currentSession.typeCampagne === "coran") {
      const juzSnap = await getDocs(
        collection(db, SESSIONS_COLLECTION, currentSessionId, "juz")
      );

      const allFinished = juzSnap.docs.every(
        d => d.data()?.status === "finished"
      );

      if (!allFinished) {
        showModalFeedback(
          "La campagne n’est pas encore totalement terminée",
          "info"
        );
        return;
      }
    }

    confirmCloseSession();
  };



})();


function modalLayout({ title, body, footer = "" }) {
  return `
    <div class="modal-header">
      <span>${title}</span>
      <button class="close-modal-btn">✕</button>
    </div>

    <div class="modal-body">
      ${body}
    </div>

    ${footer ? `<div class="modal-footer">${footer}</div>` : ""}
  `;
}

document.addEventListener("click", e => {
  if (e.target.classList.contains("close-modal-btn")) {
    closeModal(e.target.closest(".modal"));
  }
});

function openDiscussionModal(session) {
  const modal = openModal(`
    <div class="discussion-modal">
      <button class="close-modal-btn" id="closeDiscussionModal">✕</button>

      <h3 class="discussion-title">
        Discussions de la campagne
      </h3>

      <div class="discussion-body">
        <div id="modalMessagesList" class="messages"></div>

        <div class="message-form">
          <input
            id="modalMessageInput"
            class="zikr-input"
            placeholder="Écrire un message…"
            maxlength="500"
          />
          <button id="modalSendMessageBtn" class="btn btn-icon send-btn">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path d="M2 21l21-9L2 3v7l15 2-15 2v7z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `);

  // 🔥 ON RÉUTILISE LE SYSTÈME EXISTANT
  requestAnimationFrame(() => {
    loadMessages(session.id, "modalMessagesList");
  });


  document.getElementById("modalSendMessageBtn").onclick =
    document.getElementById("modalMessageInput").onkeydown = async (e) => {
      if (e.type === "keydown" && e.key !== "Enter") return;

      const input = document.getElementById("modalMessageInput");
      const text = input.value.trim();
      if (!text) return;

      await addDoc(
        collection(db, SESSIONS_COLLECTION, session.id, "messages"),
        {
          text,
          authorId: auth.currentUser.uid,
          authorPseudo: auth.currentUser.displayName,
          photoURL: auth.currentUser.photoURL || "default.jpg",
          createdAt: serverTimestamp()
        }
      );

      input.value = "";
    };

  document.getElementById("closeDiscussionModal").onclick = () => {
    if (unsubscribeMessages) {
      unsubscribeMessages();
      unsubscribeMessages = null;
    }



    closeModal(modal);
  };

}


function openJoinGroupModal() {

  const modal = openModal(modalLayout({
    title: "Rejoindre un groupe",

    body: `
      <input id="groupInviteCode" placeholder="Code du groupe" />
    `,

    footer: `
      <button id="joinGroupOk" class="btn btn-success">
        Rejoindre
      </button>
      <button id="joinGroupCancel" class="btn close-modal-btn">
        Annuler
      </button>
    `
  }));

  modal.querySelector("#joinGroupOk").onclick = async () => {

    const code = modal.querySelector("#groupInviteCode").value.trim();
    const user = auth.currentUser;

    if (!code || !user) return;

    const q = query(
      collection(db, "groups"),
      where("inviteCode", "==", code)
    );

    const snap = await getDocs(q);

    if (snap.empty) {
      showModalFeedback("Code invalide", "error");
      return;
    }

    const groupDoc = snap.docs[0];

    await updateDoc(groupDoc.ref, {
      members: arrayUnion(user.uid)
    });

    closeModal(modal);
    showModalFeedback("🎉 Groupe rejoint", "success");

    await loadSessions();
  };
}


function openCreateGroupModal() {

  let pendingCampaigns = [];


  const modal = openModal(modalLayout({
    title: "Créer un nouveau groupe",

    body: `
      <input id="groupName" placeholder="Nom du groupe" />
      <textarea id="groupDesc" placeholder="Description (optionnelle)"></textarea>

      <hr>

      <h4>👥 Membres</h4>
      <div id="membersContainer"></div>
      <button id="addMemberBtn" class="btn small">
        + Ajouter un membre
      </button>

      <hr>

      <h4>📘 Campagnes</h4>
      <div id="campaignsContainer"></div>
      <button id="addCampaignBtn" class="btn small">
        + Ajouter une campagne
      </button>
    `,

    footer: `
      <button id="createGroupOk" class="btn btn-success">Créer le groupe</button>
      <button id="cancelGroup" class="btn close-modal-btn">Annuler</button>
    `
  }));

  const membersContainer = modal.querySelector("#membersContainer");
  const campaignsContainer = modal.querySelector("#campaignsContainer");
  /* ===============================
     👥 AJOUT MEMBRE
  =============================== */

  modal.querySelector("#addMemberBtn").onclick = () => {

    const row = document.createElement("div");
    row.className = "group-member-row";
  
    row.innerHTML = `
      <input type="email" placeholder="Email du membre" class="member-email" />
      <select class="member-role">
        <option value="member">Membre</option>
        <option value="admin">Admin</option>
      </select>
  
      <button class="btn small validate-member">Valider</button>
      <button class="btn small cancel-member">Annuler</button>
    `;
  
    /* ANNULER */
    row.querySelector(".cancel-member").onclick = () => {
      row.remove();
    };
  
    /* VALIDER */
    row.querySelector(".validate-member").onclick = async () => {
  
      const emailInput = row.querySelector(".member-email");
      const roleSelect = row.querySelector(".member-role");
  
      const email = emailInput.value.trim().toLowerCase();
      const role = roleSelect.value;
  
      if (!email) {
        showModalFeedback("Email requis", "error");
        return;
      }
  
      const snap = await getDocs(
        query(collection(db, "users"), where("email", "==", email))
      );
  
      if (snap.empty) {
        showModalFeedback("Utilisateur introuvable", "error");
        return;
      }
  
      const userDoc = snap.docs[0];
      const userData = userDoc.data();
  
      const memberData = {
        uid: userDoc.id,
        email,
        role,
        pseudo: userData.pseudo || email
      };
  
      /* sauvegarde temporaire */
      row.dataset.member = JSON.stringify(memberData);
  
      /* transforme en affichage */
      row.innerHTML = `
    <div class="card unified-card">

      <div class="card-main">
        <strong>${memberData.pseudo}</strong>

        <div class="card-meta">
          ${memberData.email}
        </div>

        <div class="card-badge ${role}">
          ${role === "admin" ? "👑 Administrateur" : "👤 Membre"}
        </div>
      </div>

      <button class="btn danger full remove-member">
        Supprimer
      </button>

    </div>
  `;
  
      row.querySelector(".remove-member").onclick = () => {
        row.remove();
      };
    };
  
    membersContainer.appendChild(row);
  };

  /* ===============================
     📘 AJOUT CAMPAGNE
  =============================== */

  modal.querySelector("#addCampaignBtn").onclick = () => {
    const form = renderCampaignInlineForm();
    campaignsContainer.appendChild(form);
  };

  /* ===============================
     🔥 CRÉATION COMPLÈTE
  =============================== */

  modal.querySelector("#createGroupOk").onclick = async () => {

    const user = auth.currentUser;
    if (!user) return;
  
    const name = modal.querySelector("#groupName").value.trim();
    const desc = modal.querySelector("#groupDesc").value.trim();
  
    if (!name) {
      showModalFeedback("Nom requis", "error");
      return;
    }
  
    /* =======================
       MEMBRES
    ======================= */
    const memberRows = [...modal.querySelectorAll(".group-member-row")];

    const members = [];
    
    memberRows.forEach(row => {
      if (!row.dataset.member) return;
      members.push(JSON.parse(row.dataset.member));
    });
    
    if (!members.length) {
      showModalFeedback("Ajoutez au moins 1 membre", "error");
      return;
    }
    
    const adminCount = members.filter(m => m.role === "admin").length + 1;
    
    if (adminCount > 3) {
      showModalFeedback("Maximum 3 administrateurs", "error");
      return;
    }
    /* =======================
       CAMPAGNES INLINE
    ======================= */
  
    const campaignRows = [...modal.querySelectorAll(".group-campaign-row")];
  
    const campaigns = [];
  
    campaignRows.forEach(row => {
      if (!row.dataset.campaign) return;
      campaigns.push(JSON.parse(row.dataset.campaign));
    });
  
    if (!campaigns.length) {
      showModalFeedback("Ajoutez au moins 1 campagne", "error");
      return;
    }
  
    /* =======================
       CREATE GROUP (D'ABORD)
    ======================= */
  
    const groupRef = await addDoc(collection(db, "groups"), {
      name,
      description: desc,
      createdBy: user.uid,
      admins: [
        user.uid,
        ...members.filter(m => m.role === "admin").map(m => m.uid)
      ],
      members: [
        user.uid,
        ...members.map(m => m.uid)
      ],
      inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
      createdAt: serverTimestamp()
    });
  
    /* =======================
       CREATE CAMPAIGNS (APRÈS)
    ======================= */
  
    for (const camp of campaigns) {
      await createSession({
        ...camp,
        groupId: groupRef.id
      });
    }
  
    closeModal(modal);
    showModalFeedback("🎉 Groupe créé avec campagnes et membres", "success");
    await loadSessions();
  };

    /* ===============================
      ANNULTATION CRÉATION
  =============================== */

  modal.querySelector("#cancelGroup").onclick = () => closeModal(modal);
}


async function openDiscussionFromMenu() {
  const canAccess = await userCanAccessDiscussion(currentSession);
  if (!canAccess) {
    showModalFeedback(
      "Vous devez d’abord participer à la campagne pour accéder à la discussion.",
      "info"
    );
    return;
  }

  openDiscussionModal(currentSession);
}

function isCampaignNameAllowed(name) {
  if (!name) return false;

  const cleanName = name.toLowerCase();

  return !FORBIDDEN_WORDS.some(word =>
    cleanName.includes(word)
  );
}


async function areAllZikrFormulasFinished(sessionId) {
  const snap = await getDocs(
    collection(db, SESSIONS_COLLECTION, sessionId, 'formules')
  );

  if (snap.empty) return false;

  return snap.docs.every(docu => {
    const f = docu.data();
    const objectif = Number(f.objectif || 0);
    const finished = Number(f.finished || 0);
    return objectif > 0 && finished === objectif;
  });
}


function openConsentModal(user, userRef) {
  const modal = openModal(`
    <div>
      <h3>Protection de vos données personnelles</h3>

      <p>
        Pour continuer à utiliser Together App, vous devez accepter
        notre politique de confidentialité.
      </p>

      <p>
        Vos données (email, pseudo, participation) sont utilisées
        uniquement pour le fonctionnement de l’application.
      </p>

      <label class="consent-checkbox" style="margin-top:12px;display:block">
        <input type="checkbox" id="retroConsent" />
        <span>
          J’accepte la collecte et l’utilisation de mes données personnelles
        </span>
      </label>

      <hr style="margin:16px 0">

      <div style="display:flex;gap:8px;margin-top:12px">
        <button id="acceptConsentBtn" class="btn btn-success">
          Accepter et continuer
        </button>
        <button id="logoutConsentBtn" class="btn">
          Me déconnecter
        </button>
      </div>
    </div>
  `);

  document.getElementById('acceptConsentBtn').onclick = async () => {
    const checked = document.getElementById('retroConsent').checked;
    if (!checked) {
      showModalFeedback(
        "Vous devez accepter la politique pour continuer",
        "error"
      );
      return;
    }

    // ✅ Sauvegarde RGPD
    await setDoc(userRef, {
      consentRGPD: true,
      consentAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });

    closeModal(modal);
    showModalFeedback("Merci ! Consentement enregistré ✅", "success");

    // 🔁 relancer le flux normal
    await loadSessions();
    showPage('dashboard');
    showBottomBar();
  };

  document.getElementById('logoutConsentBtn').onclick = async () => {
    await signOut(auth);
    closeModal(modal);
  };
}


function requireAdmin(session) {
  const user = auth.currentUser;

  if (!user || !session) return false;

  if (user.uid !== session.createdBy) {
    showModalFeedback("Action réservée à l’administrateur de la campagne", "error");
    return false;
  }

  return true;
}




function showSessionsPage() {
  document.getElementById('sessionsList').hidden = false;
  document.getElementById('sessionView').hidden = true;
  hideBackBtn();          // 🔥
  // optionnel : reset scroll
  window.scrollTo({ top: 0 });
}

function showSessionPage() {
  document.getElementById('sessionsList').hidden = true;
  document.getElementById('sessionView').hidden = false;

  window.scrollTo({ top: 0 });
}


function scrollToSessionTitle() {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.sessionTitle.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    });
  });
}


function showPage(id) {
  document.querySelectorAll('.page').forEach(s => s.hidden = true);
  document.getElementById(id).hidden = false;
}

function parseCSVemails(text) {
  if (!text) return [];
  return text.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
}

/* ---------- Auth handlers (email+google) ---------- */


// Google


// Inscription Email
el.emailSignupBtn?.addEventListener('click', async () => {
  const email = el.signupEmailInput.value.trim();
  const password = el.signupPasswordInput.value.trim();
  const pseudo = el.pseudoInput.value.trim();
  const consentCheckbox = document.getElementById('consentCheckbox');



  if (!email || !password || !pseudo) {
    return showModalFeedback('Remplissez tous les champs', 'error');
  }

  if (password.length < 6) {
    showModalFeedback("Mot de passe minimum 6 caractères", "error");
    return;
  }
  try {
    // 🔒 Vérification consentement AVANT création du compte

    if (!consentCheckbox?.checked) {
      showModalFeedback(
        "Vous devez accepter la politique de confidentialité pour continuer",
        "error"
      );
      return;
    }

    // ✅ Création du compte
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    await updateProfile(cred.user, { displayName: pseudo });
    await sendEmailVerification(cred.user);

    // ✅ SAUVEGARDE DU CONSENTEMENT (TRÈS IMPORTANT)
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      pseudo,
      email,
      consentRGPD: true,
      consentAt: serverTimestamp(),
      createdAt: serverTimestamp()
    });

    showModalFeedback(
      'Compte créé. Vérifiez votre email avant connexion.',
      'success'
    );

  } catch (e) {
    console.error(e);

    switch (e.code) {
      case "auth/email-already-in-use":
        showModalFeedback("Cet email est déjà utilisé", "error", 5000);
        break;

      case "auth/invalid-email":
        showModalFeedback("Email incorrect", "error", 5000);
        break;

      case "auth/weak-password":
        showModalFeedback("Mot de passe trop faible (6 caractères minimum)", "error", 5000);
        break;

      default:
        showModalFeedback("Erreur lors de la création du compte", "error", 5000);
    }
  }

});

// Connexion Email
el.emailLoginBtn?.addEventListener('click', async () => {
  const email = el.emailInput.value.trim();
  const password = el.passwordInput.value.trim();


  if (!email || !password) {
    return showModalFeedback('Remplissez tous les champs', 'error');
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);

    // 🔒 Email/password non vérifié
    if (
      cred.user.providerData.some(p => p.providerId === 'password') &&
      !cred.user.emailVerified
    ) {
      showModalFeedback('Vérifiez votre email avant connexion.', 'error');
      await signOut(auth);
      return;
    }

    // 🔒 RGPD — vérification du consentement
    const userRef = doc(db, 'users', cred.user.uid);
    const snap = await getDoc(userRef);

    if (!snap.exists() || snap.data().consentRGPD !== true) {
      showModalFeedback(
        "Veuillez accepter la politique de confidentialité pour continuer",
        "error"
      );
      await signOut(auth);
      return;
    }

    // ✅ TOUT est OK
    showModalFeedback('Connexion réussie !', 'success');

  } catch (e) {
    if (e.message === 'Firebase: Error (auth/invalid-credential).') {
      showModalFeedback('Mot de passe incorrect', 'error');
    } else if (e.message === 'Firebase: Error (auth/invalid-email).') {
      showModalFeedback('Email incorrect', 'error');
    } else {
      showModalFeedback('Erreur de connexion', 'error');
    }
  }

});

// Mot de passe oublié
el.forgotPassword?.addEventListener('click', async (ev) => {
  ev.preventDefault();
  const email = el.emailInput.value.trim();

  if (!email) {
    return showModalFeedback('Entrez votre email pour réinitialiser', 'error');
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showModalFeedback('Email de réinitialisation envoyé', 'success');
  } catch (e) {
    console.error(e);
    showModalFeedback(e.message, 'error');
  }
});

/* ---------- Session / Campaign logic ---------- */



async function createSession({
  name,
  typeCampagne = 'coran', // 🆕 'coran' | 'zikr'
  startDate = null,
  endDate = null,
  closeDate = null,       // 🆕 date de clôture effective
  invitedEmails = [],
  inviteCode = null,
  formules = [],          // 🆕 uniquement pour zikr
  groupId = null   // 👈 AJOUT
}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Connectez-vous pour créer une session');




  const payload = {
    name,
    typeCampagne,               // 🆕
    startDate: startDate || null,
    endDate: endDate || null,
    closeDate: closeDate || null,
    groupId,
    invitedEmails: invitedEmails || [],
    inviteCode: inviteCode || null,
    createdBy: user.uid,
    adminPhotoURL: user.photoURL || 'default.jpg',
    adminPseudo: user.displayName || 'Admin',
    status: 'open',
    createdAt: serverTimestamp()
  };

  // 📌 création de la campagne
  const docRef = await addDoc(
    collection(db, SESSIONS_COLLECTION),
    payload
  );

  /* ======================================================
     📖 CAMPAGNE CORAN (EXISTANT – INCHANGÉ)
     ====================================================== */
  if (typeCampagne === 'coran') {
    for (let i = 1; i <= 30; i++) {
      const r = doc(
        db,
        SESSIONS_COLLECTION,
        docRef.id,
        'juz',
        String(i)
      );

      await setDoc(r, {
        number: i,
        status: 'free',
        assignedTo: null,
        assignedPseudo: null,
        assignedAt: null,
        finishedAt: null
      });
    }
  }

  /* ======================================================
     🧿 CAMPAGNE ZIKR (NOUVEAU)
     ====================================================== */
  if (typeCampagne === 'zikr') {
    for (const f of formules) {
      const ref = doc(
        collection(db, SESSIONS_COLLECTION, docRef.id, 'formules')
      );

      await setDoc(ref, {
        name: f.name,                 // ex: "Sourate YASSIN"
        objectif: Number(f.objectif) || 0,
        reste: Number(f.objectif) || 0,
        createdAt: serverTimestamp()
      });
    }
  }

  return docRef.id;
}


/**
 * loadSessions: only returns sessions:
 *  - public ones
 *  - OR ones where current user is creator
 *  - OR ones where current user's email is included in invitedEmails
 * If no user connected: return only public sessions.
 */


/*
async function loadSessions() {
  allVisibleSessions = [];
  el.sessionsDiv.innerHTML = '';

  const user = auth.currentUser;
  const userEmail = user?.email?.toLowerCase() || null;

  // 🔥 récupérer les groupes de l'utilisateur
  let userGroupIds = [];
  if (user) {
    const groupSnap = await getDocs(
      query(collection(db, "groups"), where("members", "array-contains", user.uid))
    );
    userGroupIds = groupSnap.docs.map(d => d.id);
  }

  const snaps = await getDocs(collection(db, SESSIONS_COLLECTION));

  snaps.forEach(snap => {
    const d = snap.data();
    let visible = false;

    // 🟢 EXISTANT
    if (user && d.createdBy === user.uid) visible = true;
    if (
      userEmail &&
      Array.isArray(d.invitedEmails) &&
      d.invitedEmails.map(x => x.toLowerCase()).includes(userEmail)
    ) visible = true;

    // 🆕 NOUVEAU : via groupe
    if (
      user &&
      d.groupId &&
      userGroupIds.includes(d.groupId)
    ) visible = true;

    if (!visible) return;

    allVisibleSessions.push({ id: snap.id, ...d });
  });

  applyFilter();
}*/

async function loadSessions() {
  allVisibleSessions = [];
  el.sessionsDiv.innerHTML = '';

  // 🔥 reset cache à chaque reload global
  groupSessionsCache.clear();

  const user = auth.currentUser;
  const userEmail = user?.email?.toLowerCase() || null;

  // 🔥 récupérer les groupes de l'utilisateur
  let userGroupIds = [];
  if (user) {
    const groupSnap = await getDocs(
      query(collection(db, "groups"), where("members", "array-contains", user.uid))
    );
    userGroupIds = groupSnap.docs.map(d => d.id);
  }

  const snaps = await getDocs(collection(db, SESSIONS_COLLECTION));

  snaps.forEach(snap => {
    const d = snap.data();
    let visible = false;

    // 🟢 créateur
    if (user && d.createdBy === user.uid) visible = true;

    // 🟢 invité
    if (
      userEmail &&
      Array.isArray(d.invitedEmails) &&
      d.invitedEmails.map(x => x.toLowerCase()).includes(userEmail)
    ) visible = true;

    // 🟢 groupe
    if (
      user &&
      d.groupId &&
      userGroupIds.includes(d.groupId)
    ) visible = true;

    if (!visible) return;

    const sessionObj = { id: snap.id, ...d };
    allVisibleSessions.push(sessionObj);

    /* =====================================================
       🔥 HYDRATATION DU CACHE GROUPES (IMPORTANT)
       ===================================================== */
    if (sessionObj.groupId) {

      if (!groupSessionsCache.has(sessionObj.groupId)) {
        groupSessionsCache.set(sessionObj.groupId, []);
      }

      groupSessionsCache.get(sessionObj.groupId).push(sessionObj);
    }
  });

  applyFilter();
}
async function loadMyGroups() {
  const user = auth.currentUser;
  if (!user) return [];

  const q = query(
    collection(db, "groups"),
    where("members", "array-contains", user.uid)
  );

  const snap = await getDocs(q);

  return snap.docs.map(d => {
    const data = d.data();
    return {
      id: d.id,
      ...data,
      members: Array.isArray(data.members) ? data.members : [],
      admins: Array.isArray(data.admins) ? data.admins : []
    };
  });


}

let groupsById = {};
let myGroups = [];

async function loadMyGroupsMap() {
  const groups = await loadMyGroups();

  groupsById = {};
  groups.forEach(g => {
    groupsById[g.id] = g.name;
  });
}

async function loadGroupsContext() {
  myGroups = await loadMyGroups();

  groupsById = {};
  myGroups.forEach(g => {
    groupsById[g.id] = g;
  });
}


async function applyFilter() {
  let list = [];
  const user = auth.currentUser;

  for (const session of allVisibleSessions) {

    /* ===== FILTRES PAR ONGLET ===== */

    // 📘 Lecture Coran
    if (currentMainFilter === "coran") {
      if (session.typeCampagne !== "coran") continue;
    }

    // 🧿 Séries Zikr
    if (currentMainFilter === "zikr") {
      if (session.typeCampagne !== "zikr") continue;
    }

    // ⏳ En cours
    if (currentMainFilter === "mine") {
      if (session.status === "closed") continue;
      if (!user) continue;

      let hasParticipated = false;

      if (session.typeCampagne === "coran") {
        hasParticipated = await userHasJuzInSession(session.id, user.uid);
      }

      if (session.typeCampagne === "zikr") {
        const snap = await getDoc(
          doc(db, SESSIONS_COLLECTION, session.id, "zikrContributions", user.uid)
        );
        hasParticipated = snap.exists();
      }

      if (!hasParticipated) continue;
    }

    // 🗂️ Clôturées


    // 🟦 Toutes → rien de plus à filtrer
    list.push(session);
  }

  // 🔥 TRI
  list.sort((a, b) => {
    const da = a.createdAt?.toDate?.() ?? 0;
    const db = b.createdAt?.toDate?.() ?? 0;
    return db - da;
  });

  renderSessions(list);
}


function activateTab(activeBtn) {
  allTabs.forEach(btn => btn.classList.remove("active"));
  activeBtn.classList.add("active");
}



btnFilterAll.onclick = e => {
  activateTab(e.target);
  currentMainFilter = "all";
  currentFilter = "toutes";
  applyFilter();
};

btnFilterCoran.onclick = e => {
  activateTab(e.target);
  currentMainFilter = "coran";
  currentFilter = "toutes";
  applyFilter();
};

btnFilterZikr.onclick = e => {
  activateTab(e.target);
  currentMainFilter = "zikr";
  currentFilter = "toutes";
  applyFilter();
};


btnGroupes.onclick = () => {
  activateTab(btnGroupes);

  renderSessionsGroupedByGroup(
    myGroups,
    allVisibleSessions
  );
};


function renderSingleSessionRow(session) {
  const row = document.createElement('div');
  row.className = 'session-row whatsapp open-session card';
  row.dataset.id = session.id;

  const dateLabel = formatMessageDate(session.createdAt);
  const start = formatDateFR(session.startDate);
  const end = formatDateFR(session.endDate);

  row.innerHTML = `
    <div class="session-avatar">
      <img src="${session.adminPhotoURL || 'default.jpg'}">
    </div>

    <div class="session-content">
      <div class="session-header">
        <div class="session-title">${session.name}</div>
        <div class="session-date">${dateLabel}</div>
      </div>

      <div class="session-meta">
        ${start || '—'} → ${end || '—'}
        • ${session.typeCampagne === 'coran' ? '📘 Coran' : '🧿 Zikr'}
        ${session.status === 'closed' ? ' • Clôturée' : ''}
      </div>
    </div>
  `;

  row.addEventListener('click', () => {
    showSessionPage();
    openSession(session);
  });

  return row;
}


function renderSessionsGroupedByGroup(groups, sessions) {
  const container = document.getElementById("sessions");
  container.innerHTML = ``;

  if (!groups.length) {
    container.innerHTML =
      `<div class="empty-state">Aucun groupe</div>`;
    return;
  }

  groups.forEach(group => {
    if (!isGroupMember(group)) return;

    const sessionsInGroup = sessions.filter(
      s => s.groupId === group.id
    );

    const groupBlock = document.createElement("div");
    groupBlock.className = "card juz zikr zikr-card free";

    // 🔹 HEADER GROUPE
    const header = document.createElement("div");

    const isAdmin = isGroupAdmin(group);


header.innerHTML = `
  <div class="group-header">
      <span class="juz-number group-name">${group.name}</span>

      <button class="group-share-btn" type="button" title="Partager le groupe">
        <i class="fa-solid fa-share"></i>
      </button>
  </div>

  <div class="zikr-body">
    <button class="toggle-contribs group-toggle" type="button" aria-expanded="false">
      <i class="fa-solid fa-users icon"></i>
      <span class="juz-badge badge-free">
        ${sessionsInGroup.length} campagne${sessionsInGroup.length > 1 ? "s" : ""}
      </span>
      <i class="fas fa-chevron-down chevron"></i>
    </button>
  </div>
`;
const toggleBtn = header.querySelector(".group-toggle");
const shareBtn = header.querySelector(".group-share-btn");

if (shareBtn) {
  const isAdmin = isGroupAdmin(group);
  const hasCode = !!group.inviteCode;

  if (!isAdmin || !hasCode) {
    shareBtn.style.display = "none";
  } else {
    shareBtn.onclick = (e) => {
      e.stopPropagation();
      shareGroupInviteWhatsApp(group);
    };
  }
}

toggleBtn.addEventListener("click", async (e) => {
  e.stopPropagation();

  const isOpen = toggleBtn.getAttribute("aria-expanded") === "true";

  /* fermer autres groupes */
  document.querySelectorAll(".group-toggle").forEach(btn => {
    if (btn !== toggleBtn) {

      btn.setAttribute("aria-expanded", "false");

      const card = btn.closest(".zikr-card");
      const d = card?.querySelector(".group-details");
      if (d) d.classList.add("hidden");
    }
  });

  /* toggle courant */
  toggleBtn.setAttribute("aria-expanded", String(!isOpen));
  details.classList.toggle("hidden", isOpen);

  /* charger preview UNIQUEMENT première ouverture */
  if (!isOpen && !details.dataset.loaded) {
    details.dataset.loaded = "1";
    await loadGroupMembers(group, details);
  }
});
    groupBlock.appendChild(header);

    const details = document.createElement("div");
    details.className = "group-details hidden";


details.innerHTML = `
  <div class="group-description">
    ${group.description || "Aucune description"}
  </div>


  <div class="group-members">
    <table class="members-table">
     <!-- <thead>
        <tr>
          <th>Pseudo</th>
          <th>Email</th>
          <th>Rôle</th>
        </tr>
      </thead>-->
      <tbody>
        <tr>
          <td colspan="2">Chargement…</td>
        </tr>
      </tbody>
    </table>

      ${isAdmin ? `
    <div class="group-actions-row">
      <button class="zikr-validate-btn add-member">👤 Ajouter membre</button>
    </div>
  ` : ""}

  </div>

  <!-- ✅ AJOUT ICI -->
  <div class="group-sessions"></div>

      ${isAdmin ? `
      <div class="group-actions-row">
        <button class="btn-finish add-session">📘 Ajouter campagne</button>
      </div>
    ` : ""}
`;
details.querySelector(".add-session")?.addEventListener("click", () => {
  openCreateSessionModal({ mode:"group-add", groupId: group.id  });
});

details.querySelector(".add-member")?.addEventListener("click", () => {
  openAddGroupMemberModal(group);
});
    groupBlock.appendChild(details);




    // 🟨 Groupe vide
    if (sessionsInGroup.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state group-empty";
      empty.textContent =
        isAdmin
          ? "Aucune campagne — vous pouvez en ajouter"
          : "Aucune campagne dans ce groupe";
      groupBlock.appendChild(empty);
    }
/*
    // 🟩 Campagnes
    sessionsInGroup.forEach(session => {
      const row = renderSingleSessionRow(session);
      groupBlock.appendChild(row);
    });
*/
const sessionsContainer = details.querySelector(".group-sessions");

if (sessionsInGroup.length === 0) {
  const empty = document.createElement("div");
  empty.className = "empty-state group-empty";
  empty.textContent =
    isAdmin
      ? "Aucune campagne — vous pouvez en ajouter"
      : "Aucune campagne dans ce groupe";

  sessionsContainer.appendChild(empty);
} else {
  const PREVIEW_LIMIT = 3;

const previewSessions = sessionsInGroup.slice(0, PREVIEW_LIMIT);

previewSessions.forEach(session => {
  const row = renderSingleSessionRow(session);
  sessionsContainer.appendChild(row);
});

  // indicateur "voir plus"
  if (sessionsInGroup.length > PREVIEW_LIMIT) {
    const more = document.createElement("div");
    more.className = "group-more";
    more.textContent = `+${sessionsInGroup.length - PREVIEW_LIMIT} autres campagnes`;
    sessionsContainer.appendChild(more);
  }
}
    container.appendChild(groupBlock);
  });
}






function renderSessions(list, options = {}) {
  const { showGroupName = false } = options;
  el.sessionsDiv.innerHTML = '';


  if (list.length === 0) {
    el.sessionsDiv.innerHTML = `<div class="empty-state">Aucune campagne</div>`;
    return;
  }




  list.forEach(session => {
    const row = document.createElement('div');
    row.className = 'session-row whatsapp open-session card';
    row.dataset.id = session.id;
    const dateLabel = formatMessageDate(session.createdAt);
    const start = formatDateFR(session.startDate);
    const end = formatDateFR(session.endDate);


    const groupLabel =
      showGroupName && session.groupId && groupsById[session.groupId]
        ? `<div class="session-group">👥 ${groupsById[session.groupId]}</div>`
        : "";


    row.innerHTML = `
  <div class="session-avatar">
    <img src="${session.adminPhotoURL || 'default.jpg'}">
  </div>

  <div class="session-content">
    <div class="session-header">
      <div class="session-title">${session.name}</div>
      <div class="session-date">${dateLabel}</div>
    </div>

    ${groupLabel}

    <div class="session-meta">
      ${start || ''} → ${end || ''}
      • ${session.typeCampagne === 'coran' ? '📘 Coran' : '🧿 Zikr'}
      ${session.status === 'closed' ? ' • Clôturée' : ' • En cours'}
    </div>
  </div>
`;




    row.addEventListener('click', () => {
      showSessionPage();
      openSession(session);
    });


    el.sessionsDiv.appendChild(row);
  });
}


document.getElementById('backToSessionsBtn')
  .addEventListener('click', () => {
    showPage('dashboard');   // 🔥 retour vers Campagnes
    showSessionsPage();      // affiche la liste
  });


const globalBackBtn = document.getElementById("globalBackBtn");
const utilitaireBackBtn = document.getElementById("utilitaireBackBtn");


function showBackBtn() {
  globalBackBtn.classList.remove("hidden");
  utilitaireBackBtn.classList.remove("hidden");
}

function hideBackBtn() {
  globalBackBtn.classList.add("hidden");
  utilitaireBackBtn.classList.add("hidden");
}

globalBackBtn.onclick = () => {
  showPage("dashboard");
  showSessionsPage();
  hideBackBtn();
};

utilitaireBackBtn.onclick = () => {
  showPage("dashboard");
  showSessionsPage();
  hideBackBtn();
};


/**
 * openSession(sessionId)
 * loads juz and attaches realtime listeners
 */
let currentSessionId = null;
let currentSession = null; // variable globale
let unsubscribers = [];

const sessionTitle = document.getElementById('sessionTitle');
const stats = document.getElementById('stats');


// opensession() refactoring
//helpers

function requireGroupAdmin(group) {
  if (!isGroupAdmin(group)) {
    showModalFeedback(
      "Action réservée aux administrateurs du groupe",
      "error"
    );
    return false;
  }
  return true;
}



function isGroupMember(group) {
  if (!group || !Array.isArray(group.members)) return false;
  return group.members.includes(auth.currentUser.uid);
}

function isGroupAdmin(group) {
  if (!group || !Array.isArray(group.admins)) return false;
  return group.admins.includes(auth.currentUser.uid);
}


async function getGroupMembersFull(group){

  // 🔥 cache
  if(groupMembersCache.has(group.id))
    return groupMembersCache.get(group.id);

  const members = group.members || [];
  if(!members.length) return [];

  // Firestore limite IN 10 → pagination
  const chunks = [];
  for(let i=0;i<members.length;i+=10)
    chunks.push(members.slice(i,i+10));

  let results = [];

  for(const ids of chunks){
    const snap = await getDocs(
      query(collection(db,"users"), where(documentId(),"in",ids))
    );

    snap.forEach(docu=>{
      const u = docu.data();
      results.push({
        uid: docu.id,
        pseudo: u.pseudo || u.displayName || u.email,
        email: u.email,
        role: group.admins?.includes(docu.id) ? "admin":"member"
      });
    });
  }

  groupMembersCache.set(group.id, results);
  return results;
}

function formatNumber(n) {
  const value = Number(n) || 0;
  return new Intl.NumberFormat("fr-FR").format(value);
}
/*
async function loadGroupMembersContext(group, modal){
  const container = modal.querySelector(".group-context-content");
  if(!container) return;

  try{
    const members = await getGroupMembersFull(group);

    if(!members.length){
      container.innerHTML = `<div class="group-context-empty">Aucun membre</div>`;
      return;
    }

    const usersSnap = await getDocs(
      query(collection(db,"users"), where(documentId(),"in",members.slice(0,10)))
    );

    container.innerHTML = usersSnap.docs.map(doc=>{
      const u = doc.data();
      const role = group.admins?.includes(doc.id) ? "Admin" : "Membre";

      return `
        <div class="group-context-item">
          <strong>${u.displayName || u.email}</strong>
          <span style="opacity:.6"> — ${role}</span>
        </div>
      `;
    }).join("");

  }catch(e){
    container.innerHTML = `<div class="group-context-empty">Erreur chargement</div>`;
  }
}
*/
async function loadGroupMembersContext(group, modal){
  const container = modal.querySelector("#groupMembersList");
  if(!container) return;

  try{
    const members = await getGroupMembersFull(group);

    if(!members.length){
      container.innerHTML = `<div class="group-context-empty">Aucun membre</div>`;
      return;
    }

    container.innerHTML = members.map(u=>`
      <div class="group-context-item">
        <strong>${u.pseudo}</strong>
        <span style="opacity:.6"> — ${u.role === "admin" ? "Admin" : "Membre"}</span>
      </div>
    `).join("");

  }catch(e){
    container.innerHTML = `<div class="group-context-empty">Erreur chargement</div>`;
    console.error(e);
  }
}

async function reloadSingleGroupUI(groupId) {

  // 1️⃣ recharger groupes en mémoire
  await loadGroupsContext();

  // 2️⃣ recharger sessions visibles
  await loadSessions();

  // 3️⃣ si onglet groupes ouvert → re-render uniquement lui
  if (currentMainFilter === "groupes" || btnGroupes.classList.contains("active")) {
    renderSessionsGroupedByGroup(myGroups, allVisibleSessions);
  }
}

function openAddGroupMemberModal(group) {
  if (!requireGroupAdmin(group)) return;

  const modal = openModal(`
    <div>
        <h3>Ajouter un membre</h3>

        <input id="memberEmail" placeholder="Email du membre" />

        <label style="margin-top:8px;display:block">
          Rôle :
          <select id="memberRole">
            <option value="member">Membre</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        
        ${renderGroupContextBlock("Membres actuels du groupe", "groupMembersList")}
        <hr>

      <div style="display:flex;gap:8px">
        <button id="addMemberOk" class="btn btn-success">Ajouter</button>
        <button id="addMemberCancel" class="btn">Annuler</button>
      </div>
    </div>
  `);
  //Charger les membres (après ouverture modal)
  loadGroupMembersContext(group, modal);
  modal.querySelector("#addMemberCancel").onclick =
    () => closeModal(modal);

  modal.querySelector("#addMemberOk").onclick = async () => {
    const email = modal.querySelector("#memberEmail").value.trim().toLowerCase();
    const role = modal.querySelector("#memberRole").value;

    if (!email) return;

    const userSnap = await getDocs(
      query(collection(db, "users"), where("email", "==", email))
    );

    if (userSnap.empty) {
      showModalFeedback("Utilisateur introuvable", "error");
      return;
    }

    const userDoc = userSnap.docs[0];
    const uid = userDoc.id;

    // 🔒 limite admins
    if (role === "admin" && group.admins.length >= 3) {
      showModalFeedback("❌ Maximum 3 administrateurs par groupe", "error");
      return;
    }

    const updates = {
      members: arrayUnion(uid)
    };

    if (role === "admin") {
      updates.admins = arrayUnion(uid);
    }

    await updateDoc(doc(db, "groups", group.id), updates);

    /* 🔥 INVALIDER LE CACHE */
    groupMembersCache.delete(group.id);

    /* 🔥 RELOAD CONTEXT GROUPE SANS QUITTER LA PAGE */
    await reloadSingleGroupUI(group.id);

    closeModal(modal);
    showModalFeedback("Membre ajouté ✅", "success");
  };

}
/*
async function getGroupSessions(groupId){
  if(groupSessionsCache.has(groupId))
    return groupSessionsCache.get(groupId);

  const snap = await getDocs(
    query(collection(db,SESSIONS_COLLECTION),where("groupId","==",groupId))
  );

  const sessions = snap.docs.map(d=>({id:d.id,...d.data()}));

  groupSessionsCache.set(groupId,sessions);
  return sessions;
}
*/
function getGroupSessions(groupId) {

  // 🔥 source unique : sessions déjà visibles
  const sessions = allVisibleSessions.filter(
    s => s.groupId === groupId
  );

  groupSessionsCache.set(groupId, sessions);
  return sessions;
}
function renderMessagesIntoList(list, snap) {
  list.innerHTML = "";
  let lastDate = "";

  snap.forEach(doc => {
    const m = doc.data();
    const isMe = auth.currentUser?.uid === m.authorId;

    const dateStr = formatMessageDate(m.createdAt);
    if (dateStr !== lastDate) {
      const badge = document.createElement("div");
      badge.className = "date-badge";
      badge.textContent = dateStr;
      list.appendChild(badge);
      lastDate = dateStr;
    }

    const div = document.createElement("div");
    div.className = `message ${isMe ? "me" : "other"}`;

    div.innerHTML = `
      <div class="message-body">
        ${!isMe ? `<img class="avatar" src="${m.photoURL || 'default.jpg'}">` : ""}
        <div class="message-bubble">
          <div class="message-author">${m.authorPseudo}</div>
          <div class="message-text">${m.text}</div>
          <div class="message-time">
            ${m.createdAt?.toDate().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })}
          </div>
        </div>
      </div>
    `;

    list.appendChild(div);
  });

  list.scrollTop = list.scrollHeight;
}

function assertValidSession(session) {
  if (!session || !session.id) {
    throw new Error("openSession attend une session complète");
  }
}

function resetDiscussion() {
  if (unsubscribeMessages) {
    unsubscribeMessages();
    unsubscribeMessages = null;
  }
  document.getElementById("messagesList")?.replaceChildren();
}

function cleanupListeners() {
  unsubscribers.forEach(u => u?.());
  unsubscribers = [];
}

function setCurrentSession(session) {
  currentSession = session;
  currentSessionId = session.id;
}


//meta 
async function loadSessionMeta(sessionId) {
  const snap = await getDoc(doc(db, SESSIONS_COLLECTION, sessionId));
  if (!snap.exists()) {
    showModalFeedback('Session introuvable', "error");
    return null;
  }
  return snap.data();
}

function formatDateFR(date) {
  if (!date) return '—';

  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d)) return '—';

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
}


function applySessionHeader(meta) {
  sessionTitle.textContent = meta.name;
  stats.style.display = 'block';

  const start = formatDateFR(meta.startDate);
  const end = formatDateFR(meta.endDate);

  el.sessionMeta.textContent =
    `${start} → ${end} • ` +
    `${meta.status === 'closed' ? 'Clôturée' : 'Ouverte'}`;
}


/// PARTAGE WHATSAPP

function shareCampaignInviteWhatsApp(meta) {
  if (!meta?.inviteCode) return;

  const link = getInviteLink(meta.inviteCode);

  const message =
    `📖 *Invitation à rejoindre la campagne*\n\n` +
    `Campagne : *${meta.name}*\n` +
    `Code : ${meta.inviteCode}\n\n` +
    `Clique ici pour rejoindre 👇\n${link}`;

  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank");
}

function shareGroupInviteWhatsApp(groupMeta) {
  if (!groupMeta?.inviteCode) return;

  const link = getInviteLink(groupMeta.inviteCode);

  const message =
    `👥 *Invitation à rejoindre le groupe*\n\n` +
    `Groupe : *${groupMeta.name}*\n` +
    `Code : ${groupMeta.inviteCode}\n\n` +
    `Clique ici pour rejoindre 👇\n${link}`;

  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank");
}

//Affichage uniquement pour admin

function setupCampaignShare(meta) {
  const btn = document.getElementById("menuShareCampaign");
  const label = document.getElementById("inviteCodeCampaign");
  if (!btn || !label) return;

  const isAdmin = auth.currentUser?.uid === meta.createdBy;
  const hasInviteCode = !!meta.inviteCode;

  if (!isAdmin || !hasInviteCode) {
    btn.style.display = "none";
    btn.onclick = null;
    return;
  }

  label.textContent = `Invitation : ${meta.inviteCode}`;
  btn.style.display = "flex";
   // 🔥 UN SEUL EVENT GARANTI
   btn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    shareCampaignInviteWhatsApp(meta);
  };
}

function setupGroupShare(groupMeta) {
  const btn = document.getElementById("menuShareGroup");
  const label = document.getElementById("inviteCodeGroup");
  if (!btn || !label) return;

  const isAdmin = auth.currentUser?.uid === groupMeta.createdBy;
  const hasInviteCode = !!groupMeta.inviteCode;

  if (!isAdmin || !hasInviteCode) {
    btn.style.display = "none";
    btn.onclick = null;
    return;
  }

  label.textContent = `Invitation : ${groupMeta.inviteCode}`;
  btn.style.display = "flex";

  btn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    shareGroupInviteWhatsApp(groupMeta);
  };
}
//UI & share menu
function showSessionView(session, meta) {
  document.getElementById('sessionView').classList.remove('hidden');
 setupCampaignShare(meta);
  if (session.typeCampagne === 'zikr') {
    showZikrCampaign(session);
  }
}

function getInviteLink(code) {
  return `${location.origin}/join?code=${encodeURIComponent(code)}`;
}


/*
function setupShareMenu(meta) {
  const menuShare = document.getElementById('menuShare');
  const inviteCodeValue = document.getElementById('inviteCodeValue');

  const isAdmin = auth.currentUser.uid === meta.createdBy;
  const hasInviteCode = !!meta.inviteCode;

  if (!isAdmin || !hasInviteCode) {
    menuShare.style.display = 'none';
    return;
  }

  inviteCodeValue.textContent = `Invitation : ${meta.inviteCode}`;
  menuShare.style.display = 'flex';
  menuShare.onclick = async e => {
    e.preventDefault();
    e.stopPropagation();
    await shareSessionInvite(meta);
  };
}
*/
/*
async function shareSessionInvite(meta) {

  const url = `${location.origin}/join?code=${encodeURIComponent(meta.inviteCode)}`;

  const shareData = {
    title: `Invitation – ${meta.name}`,
    text: `Rejoins ma campagne "${meta.name}"`,
    url: url
  };

  try {
    if (navigator.share && navigator.canShare?.(shareData)) {
      await navigator.share(shareData);
      return;
    }

    // fallback
    await navigator.clipboard.writeText(url);
    alert("Lien copié !");
  } catch (err) {
    console.log("Partage annulé");
  }
}*/

/*
function setupShareMenu(meta) {
  const menuShare = document.getElementById('menuShare');
  const inviteCodeValue = document.getElementById('inviteCodeValue');

  if (!menuShare) return;

  const isAdmin = auth.currentUser?.uid === meta.createdBy;
  const hasInviteCode = !!meta.inviteCode;

  // cacher si pas autorisé
  if (!isAdmin || !hasInviteCode) {
    menuShare.style.display = 'none';
    menuShare.onclick = null; // 🔴 important : retire anciens listeners
    return;
  }

  inviteCodeValue.textContent = `Invitation : ${meta.inviteCode}`;
  menuShare.style.display = 'flex';

  // 🔴 empêcher les multiples bindings
  menuShare.onclick = null;

  // 🔥 CLICK DIRECT (obligatoire pour iOS/Android)
  menuShare.addEventListener('click', async function handleShare(e) {
    e.preventDefault();
    e.stopPropagation();

    try {
      await shareSessionInvite(meta);
    } catch (err) {
      console.log("Share failed:", err);
    }
  }, { once: true }); // ⭐ garantit un seul appel
}
*/


function subscribeToJuzUpdates(sessionId) {
  const q = query(
    collection(db, SESSIONS_COLLECTION, sessionId, 'juz'),
    orderBy("number", "asc") // 🔥 tri serveur
  );

  const unsub = onSnapshot(
    q,
    snap => {
      const list = snap.docs.map(d => d.data());
      renderGrid(list);
    },
    err => console.error('Erreur écoute Juz :', err)
  );

  unsubscribers.push(unsub);
}


//Closed & close-campaign logic
function markClosedSession() {
  document
    .getElementById('showCodeInvitation')
    ?.classList.add('is-closed');
}


function confirmCloseSession() {
  openConfirmModal({
    title: "Clôturer la campagne",
    message: "Cette action est définitive.",
    confirmText: "Clôturer",
    danger: true,
    onConfirm: async () => {
      await updateDoc(
        doc(db, SESSIONS_COLLECTION, currentSessionId),
        {
          status: "closed",
          closedAt: serverTimestamp()
        }
      );

      // 🔄 1️⃣ recharger les sessions
      await loadSessions();

      // 🔄 2️⃣ recharger la session courante
      const updated = allVisibleSessions.find(
        s => s.id === currentSessionId
      );

      if (updated) {
        currentSession = updated;

        // 🔥 MAJ header + statut
        applySessionHeader(updated);

        // 🔒 UI campagne clôturée
        markClosedSession();
      }

      showModalFeedback("Campagne clôturée ✅", "success");
    }
  });
}




async function openSession(session) {
  assertValidSession(session);
  resetDiscussion();
  cleanupListeners();

  setCurrentSession(session);

  const meta = await loadSessionMeta(session.id);
  if (!meta) return;

  applySessionHeader(meta);
  showSessionView(session, meta); 

  initSessionTabs(session);
  scrollToSessionTitle();

  subscribeToJuzUpdates(session.id);

  if (meta.status === 'closed') {
    markClosedSession();
  }

}


//fin refactoring


async function userCanAccessDiscussion(session) {
  const user = auth.currentUser;
  if (!user) return false;

  // 📖 Coran = ancien comportement
  if (session.typeCampagne !== 'zikr') {
    return await userHasJuzInSession(session.id, user.uid);
  }

  // 🧿 Zikr = a contribué ?
  const snap = await getDoc(
    doc(db, SESSIONS_COLLECTION, session.id, 'zikrContributions', user.uid)
  );

  return snap.exists();
}



/* ---------- Grid rendering & click handling ---------- */
const juzDetails = {
  1: {
    description: "Introduction du Coran, fondements de la foi et appel à l’adoration sincère.",
    debut: "S.1 V.1",
    fin: "S.2 V.141"
  },
  2: {
    description: "Lois religieuses et identité de la communauté musulmane.",
    debut: "S.2 V.142",
    fin: "S.2 V.252"
  },
  3: {
    description: "Relations intercommunautaires et histoire des prophètes.",
    debut: "S.2 V.253",
    fin: "S.3 V.92"
  },
  4: {
    description: "Justice sociale, droits des femmes et organisation familiale.",
    debut: "S.3 V.93",
    fin: "S.4 V.23"
  },
  5: {
    description: "Lois familiales, héritage et protection des plus vulnérables.",
    debut: "S.4 V.24",
    fin: "S.4 V.147"
  },
  6: {
    description: "Responsabilité morale, obéissance divine et alliances.",
    debut: "S.4 V.148",
    fin: "S.5 V.81"
  },
  7: {
    description: "Fidélité aux engagements et récits des communautés passées.",
    debut: "S.5 V.82",
    fin: "S.6 V.110"
  },
  8: {
    description: "Unicité de Dieu et rejet de l’idolâtrie.",
    debut: "S.6 V.111",
    fin: "S.7 V.87"
  },
  9: {
    description: "Récits des peuples anciens et avertissements divins.",
    debut: "S.7 V.88",
    fin: "S.8 V.40"
  },
  10: {
    description: "Confiance en Dieu et constance face aux épreuves.",
    debut: "S.8 V.41",
    fin: "S.9 V.92"
  },
  11: {
    description: "Sincérité, repentir et justice divine.",
    debut: "S.9 V.93",
    fin: "S.11 V.5"
  },
  12: {
    description: "Histoires prophétiques et leçon de patience.",
    debut: "S.11 V.6",
    fin: "S.12 V.52"
  },
  13: {
    description: "Foi, persévérance et victoire de la vérité.",
    debut: "S.12 V.53",
    fin: "S.14 V.52"
  },
  14: {
    description: "Mission prophétique, sagesse et gratitude.",
    debut: "S.15 V.1",
    fin: "S.16 V.128"
  },
  15: {
    description: "Morale, récits édifiants et rappel de l’au-delà.",
    debut: "S.17 V.1",
    fin: "S.18 V.74"
  },
  16: {
    description: "Science divine, épreuves humaines et guidance.",
    debut: "S.18 V.75",
    fin: "S.20 V.135"
  },
  17: {
    description: "Prophètes, justice divine et résurrection.",
    debut: "S.21 V.1",
    fin: "S.22 V.78"
  },
  18: {
    description: "Foi sincère, comportement éthique et communauté.",
    debut: "S.23 V.1",
    fin: "S.25 V.20"
  },
  19: {
    description: "Miséricorde divine et distinction entre vérité et mensonge.",
    debut: "S.25 V.21",
    fin: "S.27 V.55"
  },
  20: {
    description: "Savoir, humilité et signes de la création.",
    debut: "S.27 V.56",
    fin: "S.29 V.45"
  },
  21: {
    description: "Responsabilité morale et préparation à l’au-delà.",
    debut: "S.29 V.46",
    fin: "S.33 V.30"
  },
  22: {
    description: "Éthique sociale et législation islamique.",
    debut: "S.33 V.31",
    fin: "S.36 V.27"
  },
  23: {
    description: "Message prophétique et miséricorde universelle.",
    debut: "S.36 V.28",
    fin: "S.39 V.31"
  },
  24: {
    description: "Lumière divine, purification morale et foi.",
    debut: "S.39 V.32",
    fin: "S.41 V.46"
  },
  25: {
    description: "Unicité de Dieu et finalité de l’existence humaine.",
    debut: "S.41 V.47",
    fin: "S.45 V.37"
  },
  26: {
    description: "Patience, appel à Dieu et victoire spirituelle.",
    debut: "S.46 V.1",
    fin: "S.51 V.30"
  },
  27: {
    description: "Jugement dernier et rappel puissant.",
    debut: "S.51 V.31",
    fin: "S.57 V.29"
  },
  28: {
    description: "Discipline spirituelle et règles communautaires.",
    debut: "S.58 V.1",
    fin: "S.66 V.12"
  },
  29: {
    description: "Courtes sourates centrées sur la foi et l’au-delà.",
    debut: "S.67 V.1",
    fin: "S.77 V.50"
  },
  30: {
    description: "Rappels finaux, monothéisme et destinée humaine.",
    debut: "S.78 V.1",
    fin: "S.114 V.6"
  }
};


function renderGrid(juzData) {
  el.grid.innerHTML = '';
  let finished = 0;

  juzData.forEach(j => {
    if (!j) return;
    if (j.status === 'finished') finished++;

    const card = document.createElement('div');
    card.className = `card juz ${j.status || 'free'}`;
    card.dataset.juzNumber = j.number;

    const pseudo = j.assignedPseudo || '';

    // 🏷️ badge statut
    let statusLabel = '';
    let statusClass = '';

    if (j.status === 'free') {
      statusLabel = 'disponible';
      statusClass = 'badge-free';
    }

    if (j.status === 'assigned') {
      statusLabel = `en cours`;
      statusClass = 'badge-assigned';
    }

    if (j.status === 'finished') {
      statusLabel = `terminé`;
      statusClass = 'badge-finished';
    }


    const total = j.status === 'free' ? 0 : 1;
    const finishedJ = j.status === 'finished' ? 1 : 0;
    const pendingJ = j.status === 'assigned' ? 1 : 0;

    card.innerHTML = `
    <div class="juz-header">
        <span class="juz-number">Juz N° ${j.number}</span>
        <span class="juz-number">${juzDetails[j.number].debut}</span>
    </div>
  
    <div class="zikr-body">
  
      <button class="toggle-contribs" type="button" aria-expanded="false">
        <i class="fas fa-users"></i>
        <span class="juz-badge ${statusClass}">${statusLabel}</span>
        <i class="fas fa-chevron-down chevron"></i>
      </button>
  
      <div class="zikr-contribs hidden">
       
  
        
          <div class="contrib-header">
            <strong>${pseudo || "Aucun contributeur"}</strong>
          </div>

          <div class="contrib-stats">
            <div class="stat"><strong>Choisi : ${formatNumber(total)}</strong></div>
            <div class="stat success"><strong>✔ Terminé : ${formatNumber(finishedJ)}</strong></div>
            <div class="stat warning"><strong>⏳ En attente : ${formatNumber(pendingJ)}</strong></div>

          </div>

          <div class="zikr-info">
            <div class="juz-actions">
              <button class="contrib-btn btn-assign">
                Choisir
              </button>
              <button class="contrib-btn btn-finish ">
                Terminer
              </button>
           </div>
          </div>

          <div class="contrib-card">
          

        </div>

    <hr>

    <table class="zikr-table zikr-totals-table">
      <tr>
        <td class="label">N°</td>
        <td class="value"><strong>${j.number}</strong></td>
      </tr>
      <tr>
        <td class="label">Début</td>
        <td class="value"><strong>${juzDetails[j.number].debut}</strong></td>
      </tr>
      <tr>
        <td class="label">Fin</td>
        <td class="value"><strong>${juzDetails[j.number].fin}</strong></td>
      </tr>

      <!-- Input pleine largeur -->
      <tr>
        <td colspan="2">
            <p>${juzDetails[j.number].description}</p>
        </td>
      </tr>
    </table>






</div>
</div>
  `;

    const assignBtn = card.querySelector('.btn-assign');
    const finishBtn = card.querySelector('.btn-finish');

    const user = auth.currentUser;
    const isMine = j.assignedTo === user?.uid;

    // États des boutons
    if (j.status === 'free') {
      finishBtn.style.display = 'none';
    }

    if (j.status === 'assigned') {
      assignBtn.style.display = 'none';

      if (!isMine) {
        finishBtn.disabled = true;
      }
    }

    if (j.status === 'finished') {
      assignBtn.style.display = 'none';
      finishBtn.style.display = 'none';
    }


    const toggleBtn = card.querySelector('.toggle-contribs');
    const contribsBox = card.querySelector('.zikr-contribs');
/*
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();

      const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';

      toggleBtn.setAttribute('aria-expanded', String(!isOpen));
      contribsBox.classList.toggle('hidden', isOpen);
    });

*/


    assignBtn?.addEventListener('click', (e) => {
      e.stopPropagation();

      openConfirmModal({
        title: "Choisir ce Juz",
        message: `Voulez-vous vous engager à lire le Juz n°${j.number} ?`,
        confirmText: "Oui, je choisis",
        onConfirm: async () => {
          const user = auth.currentUser;
          if (!user) return;

          const userSnap = await getDoc(doc(db, 'users', user.uid));
          const pseudo = userSnap.data()?.pseudo || 'Utilisateur';

          await updateDoc(
            doc(db, SESSIONS_COLLECTION, currentSessionId, 'juz', String(j.number)),
            {
              status: 'assigned',
              assignedTo: user.uid,
              assignedPseudo: pseudo,
              assignedAt: serverTimestamp()
            }
          );

          showModalFeedback("📖 Juz choisi avec succès", "success");
        }
      });
    });



    finishBtn?.addEventListener('click', (e) => {
      e.stopPropagation();

      openConfirmModal({
        title: "Terminer le Juz",
        message: `Confirmez-vous avoir terminé le Juz n°${j.number} ?`,
        confirmText: "Oui, terminé",
        danger: true,
        onConfirm: async () => {
          const user = auth.currentUser;
          if (!user || j.assignedTo !== user.uid) return;

          await updateDoc(
            doc(db, SESSIONS_COLLECTION, currentSessionId, 'juz', String(j.number)),
            {
              status: 'finished',
              finishedAt: serverTimestamp()
            }
          );

          showModalFeedback("✅ Juz marqué comme terminé", "success");
        }
      });
    });


    el.grid.appendChild(card);
  });


  if (currentSession?.typeCampagne === 'coran') {
    el.stats.textContent = `Terminés : ${finished} / 30`;
  }

}

async function populateGroupSelect(select, selectedGroupId = null) {
  const groups = await loadMyGroups();

  groups.forEach(g => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = g.name;

    if (g.id === selectedGroupId) {
      opt.selected = true;
    }

    select.appendChild(opt);
  });
}


function renderCampaignForm(session = null) {

  return `
      <input id="ns_name" placeholder="Nom de la campagne" />

      <label>
        Groupe :
        <select id="ns_group">
          <option value="">— Aucun —</option>
        </select>
      </label>

      <label style="margin-top:8px;display:block">
        Type de campagne :
        <select id="ns_type">
          <option value="coran">Lecture Coran</option>
          <option value="zikr">Série de Zikr</option>
        </select>
      </label>

      <div id="zikrFormulasCreate" style="display:none;margin-top:10px">
        <h4>Formules de Zikr</h4>

        <div class="zikr-formula">
          <input placeholder="Nom formule" class="zf-name" />
          <input type="number" placeholder="Objectif" class="zf-target" />
        </div>

        <button id="addFormulaBtn" class="btn small" style="margin-top:6px">
          + Ajouter une formule
        </button>
      </div>

      <div style="display:flex;gap:8px;margin-top:6px">
        <label style="flex:1">
          Début:
          <input id="ns_start" type="date" />
        </label>
        <label style="flex:1">
          Fin:
          <input id="ns_end" type="date" />
        </label>
      </div>

      <div id="invitedRow" style="margin-top:8px">
        <input id="ns_invited"
               placeholder="Invités: mame@ex.com, astou@ex.com" />
      </div>

      <div id="genCodeRow" style="margin-top:8px">
        <small>Un code d'invitation sera généré</small>
      </div>
  `;
}

function renderCampaignInlineForm() {

  const row = document.createElement("div");
  row.className = "group-campaign-row";

  row.innerHTML = `
    <div class="campaign-inline-form">

      <input class="c-name" placeholder="Nom de la campagne" />

      <select class="c-type">
        <option value="coran">📘 Coran</option>
        <option value="zikr">🧿 Zikr</option>
      </select>

      <div class="c-zikr hidden">
        <div class="formula-list"></div>
        <button class="btn small add-formula">+ Formule</button>
      </div>

      <div class="dates">
        <input type="date" class="c-start">
        <input type="date" class="c-end">
      </div>

      <div class="inline-actions">
        <button class="btn btn-success save-campaign">Valider</button>
        <button class="btn cancel-campaign">Supprimer</button>
      </div>

    </div>
  `;

  /* TYPE CHANGE */
  const type = row.querySelector(".c-type");
  const zikr = row.querySelector(".c-zikr");

  type.onchange = () => {
    zikr.classList.toggle("hidden", type.value !== "zikr");
  };

  /* ADD FORMULA */
  row.querySelector(".add-formula").onclick = () => {
    const div = document.createElement("div");
    div.className = "formula-row";
    div.innerHTML = `
      <input class="f-name" placeholder="Nom formule">
      <input type="number" class="f-objectif" placeholder="Objectif">
    `;
    zikr.querySelector(".formula-list").appendChild(div);
  };

  /* DELETE */
  row.querySelector(".cancel-campaign").onclick = () => {
    row.remove();
  };

  /* SAVE */
  row.querySelector(".save-campaign").onclick = () => {

    const name = row.querySelector(".c-name").value.trim();
    const typeVal = row.querySelector(".c-type").value;
    const start = row.querySelector(".c-start").value;
    const end = row.querySelector(".c-end").value;

    if (!name || !start || !end) {
      showModalFeedback("Champs campagne incomplets", "error");
      return;
    }

    let formules = [];

    if (typeVal === "zikr") {
      row.querySelectorAll(".formula-row").forEach(f => {
        const fname = f.querySelector(".f-name").value.trim();
        const objectif = Number(f.querySelector(".f-objectif").value);
        if (fname && objectif > 0)
          formules.push({ name: fname, objectif });
      });

      if (!formules.length) {
        showModalFeedback("Ajoutez une formule de zikr", "error");
        return;
      }
    }

    const data = {
      name,
      typeCampagne: typeVal,
      startDate: start,
      endDate: end,
      formules
    };

    // remplace formulaire par preview
    row.dataset.campaign = JSON.stringify(data);

    row.innerHTML = `
      <div class="card unified-card">
        <strong>${name}</strong>
        <div>${typeVal === "coran" ? "📘 Coran" : "🧿 Zikr"}</div>
        <div>${formatDateFR(start)} → ${formatDateFR(end)}</div>
        <button class="btn danger full remove-campaign">Supprimer</button>
      </div>
    `;

    row.querySelector(".remove-campaign").onclick = () => row.remove();
  };

  return row;
}

/* ---------- UI: create session modal ---------- */



function renderGroupContextBlock(title, id, contentHTML = "") {
  return `
    <div class="group-context-block">
      <div class="group-context-title">${title}</div>
      <div class="group-context-content" id="${id}">
        ${contentHTML || `<div class="group-context-empty">Chargement...</div>`}
      </div>
    </div>
  `;
}

async function loadGroupSessionsContext(groupId, modal){
  const container = modal.querySelector("#groupSessionsList");
  if(!container) return;

  try{
    const sessions = getGroupSessions(groupId);

    if(!sessions.length){
      container.innerHTML =
        `<div class="group-context-empty">Aucune campagne pour ce groupe</div>`;
      return;
    }

    container.innerHTML = sessions.map(s=>`
      <div class="group-context-item">
        <strong>${s.name}</strong>
        <span style="opacity:.6">
          — ${s.typeCampagne === "zikr" ? "🧿 Zikr" : "📘 Coran"}
        </span>
      </div>
    `).join("");

  }catch(e){
    console.error(e);
    container.innerHTML =
      `<div class="group-context-empty">Erreur chargement</div>`;
  }
}
async function openCreateSessionModal(options = {}) {

  return new Promise(async resolve => {

    /* =========================
       OPTIONS / MODES
    ========================= */

    const session = options.session || null;
    const mode = options.mode || "create";

    const isEditMode = mode === "edit";
    const isDuplicateMode = mode === "duplicate";
    const isGroupAddMode = mode === "group-add";
    const isReturnMode = mode === "group-bulk" || options.returnData === true;

    const forcedGroupId = options.groupId || null;


    /* =========================
       MODAL UI
    ========================= */

    const modal = openModal(modalLayout({
      title:
        isEditMode ? "Modifier la campagne" :
          isDuplicateMode ? "Dupliquer la campagne" :
            isGroupAddMode ? "Ajouter une campagne au groupe" :
              "Nouvelle campagne",

              body:
              renderCampaignForm(session) +
              (isGroupAddMode
                ? renderGroupContextBlock("Campagnes actuelles du groupe", "groupSessionsList")
                : ""),

      footer: `
        <button id="ns_create" class="btn btn-success">
          ${isEditMode ? "Enregistrer" :
          isReturnMode ? "Ajouter" :
            "Créer"}
        </button>
        <button id="ns_cancel" class="btn close-modal-btn">Annuler</button>
      `
    }));


    /* =========================
       GROUPE FORCÉ
    ========================= */

    const groupSelect = modal.querySelector("#ns_group");
    if (groupSelect) {
      await populateGroupSelect(groupSelect, forcedGroupId);
      if (isGroupAddMode && forcedGroupId) {
        requestAnimationFrame(() => {
          loadGroupSessionsContext(forcedGroupId, modal);
        });
      }
      if (forcedGroupId) {
        groupSelect.value = forcedGroupId;
        groupSelect.disabled = true;
      }
    }


    /* =========================
       PRÉREMPLISSAGE
    ========================= */

    if (session) {
      modal.querySelector('#ns_name').value = session.name || '';
      modal.querySelector('#ns_type').value = session.typeCampagne || 'coran';
      modal.querySelector('#ns_start').value = session.startDate || '';
      modal.querySelector('#ns_end').value = session.endDate || '';

      if (Array.isArray(session.invitedEmails)) {
        modal.querySelector('#ns_invited').value =
          session.invitedEmails.join(', ');
      }

      if (isEditMode) {
        modal.querySelector('#ns_type').disabled = true;
      }
    }


    /* =========================
       ZIKR UI
    ========================= */

    const typeSelect = modal.querySelector("#ns_type");
    const zikrBlock = modal.querySelector("#zikrFormulasCreate");
    const addFormulaBtn = modal.querySelector("#addFormulaBtn");

    function updateTypeUI() {
      zikrBlock.style.display =
        typeSelect.value === "zikr" ? "block" : "none";
    }

    updateTypeUI();
    typeSelect.addEventListener("change", updateTypeUI);

    addFormulaBtn.addEventListener("click", () => {
      const div = document.createElement("div");
      div.className = "zikr-formula";
      div.innerHTML = `
        <input placeholder="Nom formule" class="zf-name" />
        <input type="number" placeholder="Objectif" class="zf-target" />
      `;
      zikrBlock.insertBefore(div, addFormulaBtn);
    });


    /* =========================
       DATES
    ========================= */

    const startDate = modal.querySelector("#ns_start");
    const endDate = modal.querySelector("#ns_end");

    const today = new Date().toISOString().split("T")[0];
    startDate.min = today;
    endDate.min = today;
    endDate.disabled = !startDate.value;

    startDate.addEventListener("change", () => {
      endDate.min = startDate.value;
      endDate.disabled = false;
    });


    /* =========================
       READ FORM
    ========================= */

    function readForm() {

      const name = modal.querySelector('#ns_name').value.trim();
      if (!name) throw "Nom requis";

      if (!isCampaignNameAllowed(name))
        throw "Nom de campagne inapproprié";

      const typeCampagne = modal.querySelector('#ns_type').value;
      const start = startDate.value;
      const end = endDate.value;

      if (!start || !end)
        throw "Dates obligatoires";

      let formules = [];

      if (typeCampagne === "zikr") {
        modal.querySelectorAll('.zikr-formula').forEach(row => {
          const fname = row.querySelector('.zf-name').value.trim();
          const target = Number(row.querySelector('.zf-target').value);
          if (fname && target > 0)
            formules.push({ name: fname, objectif: target });
        });

        if (!formules.length)
          throw "Ajoutez au moins une formule";
      }

      return {
        name,
        typeCampagne,
        startDate: start,
        endDate: end,
        invitedEmails: parseCSVemails(modal.querySelector('#ns_invited').value),
        formules,
        groupId: modal.querySelector("#ns_group")?.value || null,
        inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase()
      };
    }


    /* =========================
       ACTION PRINCIPALE
    ========================= */

    modal.querySelector('#ns_create').onclick = async () => {

      try {

        const data = readForm();

        /* ===== GROUP BULK ===== */
        if (isReturnMode) {
          closeModal(modal);
          resolve(data);
          return;
        }

        /* ===== EDIT ===== */
        if (isEditMode) {
          await updateDoc(doc(db, SESSIONS_COLLECTION, session.id), {
            ...data,
            updatedAt: serverTimestamp()
          });

          showModalFeedback("Campagne mise à jour", "success");
          closeModal(modal);
          await loadSessions();
          return;
        }

        /* ===== DUPLICATE ===== */
        if (isDuplicateMode) {
          await createSession(data);
          showModalFeedback("Campagne dupliquée", "success");
          closeModal(modal);
          await loadSessions();
          return;
        }

        /* ===== CREATE / GROUP ADD ===== */
        await createSession(data);

        if (data.groupId) {
          groupSessionsCache.delete(data.groupId);
          await reloadSingleGroupUI(data.groupId);
        }

        closeModal(modal);
        showModalFeedback("Campagne ajoutée au groupe", "success");

      } catch (e) {
        showModalFeedback(e, "error");
      }
    };


    modal.querySelector('#ns_cancel').onclick = () => {
      closeModal(modal);
      resolve(null);
    };

  });
}

document.getElementById('menuEdit').onclick = () => {
  if (!requireAdmin(currentSession)) return;

  if (currentSession.status === 'closed') {
    showModalFeedback("Impossible de modifier une campagne clôturée", "info");
    return;
  }

  //openCreateSessionModal(currentSession);
  // édition
  openCreateSessionModal({ mode: "edit", groupId: currentSession.groupId });

  
};
/*
document.getElementById('menuDuplicate').onclick = () => {
  if (!requireAdmin(currentSession)) return;

  // openCreateSessionModal(currentSession);
  // duplication
  openCreateSessionModal({ mode: "duplicate", currentSession });
};*/

document.getElementById('openPrivacyInfo').addEventListener('click', (e) => {
  e.preventDefault();

  const modal = openModal(`
    <div>
      <h3>Protection de vos données personnelles</h3>

      <p>
        Dans le cadre de l’utilisation de Together App, nous collectons et utilisons
        certaines données personnelles nécessaires au bon fonctionnement du service,
        notamment votre adresse e-mail, votre pseudo et votre mot de passe.
      </p>

      <p>
        À terme, avec votre accord, des données de localisation pourront être utilisées
        afin d’améliorer certaines fonctionnalités liées à la position géographique.
      </p>

      <p>
        Vos données sont utilisées exclusivement dans le cadre de l’application,
        ne sont ni revendues ni partagées à des tiers, et sont protégées conformément
        à la réglementation en vigueur.
      </p>

      <hr style="margin:16px 0">

      <button class="btn btn-success" id="closePrivacyModal">
        J’ai compris
      </button>
    </div>
  `);


  modal.querySelector('#closePrivacyModal').onclick = () => closeModal(modal);
});





function showZikrCampaign(session) {

  const colRef = collection(
    db,
    SESSIONS_COLLECTION,
    session.id,
    'formules'
  );

  const unsub = onSnapshot(colRef, snap => {
    const formules = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    // 📊 STATS ZIKR
    const total = formules.length;
    const finished = formules.filter(f =>
      Number(f.objectif || 0) > 0 &&
      Number(f.finished || 0) === Number(f.objectif || 0)
    ).length;

    el.stats.textContent = `Terminés : ${finished} / ${total}`;

    renderZikrFormulas(formules, session.id);
  });


  // 🔥 IMPORTANT : enregistrer pour cleanup
  unsubscribers.push(unsub);
}


function getZikrStatus(objectif, current, finished) {
  // Rien choisi
  if (!current || current === 0) {
    return { key: 'free', label: 'disponible' };
  }

  // Tout choisi MAIS pas tout terminé
  if (current === objectif && finished < objectif) {
    return { key: 'assigned', label: 'en cours' };
  }

  // Tout choisi ET tout terminé
  if (current === objectif && finished === objectif) {
    return { key: 'finished', label: 'terminé' };
  }

  // Cas général : en cours
  return { key: 'assigned', label: 'en cours' };
}

async function renderZikrFormulas(formules, sessionId) {
  const container = document.getElementById('zikrFormulas');
  container.innerHTML = '';

  for (const f of formules) {
    const objectif = Number(f.objectif) || 0;
    const current = Number(f.current || 0);

    const finished = Number(f.finished || 0);
    const reste = Math.max(0, objectif - current);



    const status = getZikrStatus(objectif, current, finished);


    // 🔥 contributions
    const contribSnap = await getDocs(
      collection(
        db,
        SESSIONS_COLLECTION,
        sessionId,
        'formules',
        f.id,
        'contributions'
      )
    );

    const contributions = contribSnap.docs.map(d => ({
      uid: d.id,        // 🔥 UID réel
      ...d.data()
    }));

    const contributorsHtml = contributions.length
      ? `
  <table class="zikr-table zikr-contribs-table">
    ${contributions.map(c => {
        const total = Number(c.value || 0);
        const finishedC = Number(c.finished || 0);
        const pending = Math.max(0, total - finishedC);
        const isOwner = c.uid === auth.currentUser.uid;

        return `
        <tr class="zikr-contributor" data-uid="${c.uid}">
          <td class="label contrib-name">
            ${c.pseudo}
          </td>

          <td class="value contrib-value">
            <div class="contrib-stats">
              <div class="stat">Choisi : <strong>${formatNumber(total)}</strong></div>
              <div class="stat success">✔ Terminé : ${formatNumber(finishedC)}</div>
              <div class="stat warning">⏳ En attente : ${formatNumber(pending)}</div>
            </div>
          </td>


          <td class="value contrib-actions">
            <button class="contrib-btn btn-finish"
              ${!isOwner || pending === 0 ? 'disabled' : ''}>
              Terminer
            </button>
          </td>
        </tr>
      `;
      }).join('')}
  </table>
`
      : `<div class="contrib-header">
            <strong>Aucun contributeur</strong>
          </div>
      
      `;


    const card = document.createElement('div');

    card.className = `card juz zikr zikr-card ${status.key}`;


    card.dataset.formuleId = f.id;


    card.innerHTML = `
    <div class="zikr-header">
      <span class="zikr-title">${f.name}</span>
      <span class="juz-badge badge-free">${formatNumber(objectif)}</span>
    </div>

<div class="zikr-body">

  <button class="toggle-contribs" type="button" aria-expanded="false">
    <i class="fas fa-users"></i>
    <span class="juz-badge badge-${status.key}">${status.label}</span>
    <i class="fas fa-chevron-down chevron"></i>
  </button>

  <div class="zikr-contribs hidden">
    ${contributorsHtml}
    
    <hr>

    <!-- Tableau sans bordure -->
    <table class="zikr-table zikr-totals-table">
      <tr>
        <td class="label">Total déjà choisi</td>
        <td class="value"><strong>${formatNumber(current)}</strong></td>
      </tr>
      <tr>
        <td class="label">Total déjà terminé</td>
        <td class="value"><strong>${formatNumber(finished)}</strong></td>
      </tr>
      <tr>
        <td class="label">Reste à choisir</td>
        <td class="value"><strong>${formatNumber(reste)}</strong></td>
      </tr>

      <!-- Input pleine largeur -->
<tr>
  <td colspan="2">
    <div class="zikr-input-wrapper">
      <input
        name="${f.id}"
        type="number"
        min="1"
        max="${reste}"
        placeholder="Choix"
        class="zikr-input"
        data-formule-id="${f.id}"
        ${reste === 0 ? 'disabled' : ''}
      />

      <button
        class="zikr-validate-btn"
        ${reste === 0 ? 'disabled' : ''}
      >
        Valider
      </button>
    </div>
  </td>
</tr>


    </table>

  </div>
</div>
`;


    const input = card.querySelector('.zikr-input');
    const validateBtn = card.querySelector('.zikr-validate-btn');



    validateBtn.addEventListener('click', (e) => {
      e.stopPropagation();

      const raw = input.value.trim();
      const value = Number(raw);

      if (!raw || Number.isNaN(value) || value <= 0) {
        showModalFeedback("Veuillez entrer un nombre valide", "error");
        return;
      }

      openConfirmModal({
        title: "Confirmer la contribution",
        message: `Voulez-vous valider une contribution de ${value} pour « ${f.name} » ?`,
        confirmText: "Valider",
        onConfirm: async () => {
          await validateZikrFormula(
            currentSessionId,
            f.id,
            card
          );
        }
      });
    });


    card.querySelectorAll('.contrib-btn.btn-finish').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();

        openConfirmModal({
          title: "Terminer la contribution",
          message: "Confirmez-vous avoir terminé votre contribution ?",
          confirmText: "Oui, terminé",
          danger: true,
          onConfirm: async () => {
            const row = btn.closest('.zikr-contributor');
            const uid = row.dataset.uid;

            if (uid !== auth.currentUser.uid) {
              showModalFeedback(
                "❌ Vous ne pouvez terminer que votre contribution",
                "error"
              );
              return;
            }

            const formulaId = card.dataset.formuleId;
            await finishZikrContribution(
              currentSessionId,
              formulaId,
              card
            );
          }
        });
      });

    });


    // 🔽 toggle contributeurs

    const toggleBtn = card.querySelector('.toggle-contribs');
    const contribsBox = card.querySelector('.zikr-contribs');

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();

      const isOpen = !contribsBox.classList.contains('hidden');

      contribsBox.classList.toggle('hidden');
      toggleBtn.setAttribute('aria-expanded', String(!isOpen));
    });



    container.appendChild(card);
  }
}

async function finishZikrContribution(sessionId, formulaId, card) {
  const user = auth.currentUser;
  if (!user) return;

  const contribRef = doc(
    db,
    SESSIONS_COLLECTION,
    sessionId,
    'formules',
    formulaId,
    'contributions',
    user.uid
  );

  const snap = await getDoc(contribRef);
  if (!snap.exists()) {
    showModalFeedback("❌ Aucune contribution trouvée", "error");
    return;
  }

  const data = snap.data();
  const value = Number(data.value || 0);
  const alreadyFinished = Number(data.finished || 0);

  if (alreadyFinished >= value) {
    showModalFeedback("✅ Contribution déjà terminée");
    return;
  }

  const toFinish = value - alreadyFinished;

  // 🔥 1️⃣ marquer la contribution comme terminée
  await updateDoc(contribRef, {
    finished: increment(toFinish),
    isFinished: true,
    updatedAt: serverTimestamp()
  });

  // 🔥 2️⃣ incrémenter le total terminé de la formule
  const formulaRef = doc(
    db,
    SESSIONS_COLLECTION,
    sessionId,
    'formules',
    formulaId
  );

  await updateDoc(formulaRef, {
    finished: increment(toFinish)
  });

  showModalFeedback("🎉 Contribution marquée comme terminée", "success");

  // UX locale
  updateLocalFinishedUI(card, toFinish);
}

function updateLocalFinishedUI(card, value) {
  const row = card.querySelector(
    `.zikr-contributor[data-uid="${auth.currentUser.uid}"]`
  );

  if (row) {
    row.classList.add('finished');
  }
}

document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;

    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));

    tab.classList.add('active');
    document.getElementById(target).classList.add('active');
  });
});



//FIN

async function validateZikrFormula(sessionId, formulaId, card) {
  const user = auth.currentUser;
  if (!user) return;

  const input = card.querySelector('.zikr-input');
  const raw = input.value.trim();
  const value = Number(raw);

  // ❌ validations UI
  if (!raw || Number.isNaN(value) || value <= 0) {
    showModalFeedback("❌ Entrez un nombre valide", "error");
    return;
  }

  const formulaRef = doc(
    db,
    SESSIONS_COLLECTION,
    sessionId,
    'formules',
    formulaId
  );

  const snap = await getDoc(formulaRef);
  if (!snap.exists()) return;

  const data = snap.data();

  const objectif = Number(data.objectif || 0);
  const current = Number(data.current || 0);
  const finished = Number(data.finished || 0);
  const reste = Math.max(0, objectif - current);

  // 🛑 objectif déjà entièrement terminé
  if (current === objectif && finished === objectif) {
    showModalFeedback("✅ Cette formule est déjà totalement terminée", "info");
    input.value = '';
    return;
  }

  // 🛑 dépassement
  if (value > reste) {
    showModalFeedback(
      `❌ Vous ne pouvez pas dépasser le reste (${reste})`,
      "error"
    );
    return;
  }

  // ℹ️ info si l'utilisateur recommence après une validation
  const contribRef = doc(
    db,
    SESSIONS_COLLECTION,
    sessionId,
    'formules',
    formulaId,
    'contributions',
    user.uid
  );

  const contribSnap = await getDoc(contribRef);
  if (contribSnap.exists() && contribSnap.data()?.isFinished) {
    showModalFeedback(
      "ℹ️ Vous avez déjà validé une contribution. Une nouvelle contribution démarre.",
      "info",
      4000
    );
  }

  // ✅ calculs
  const newCurrent = current + value;
  const newReste = objectif - newCurrent;

  // 🔄 mise à jour formule
  await updateDoc(formulaRef, {
    current: newCurrent,
    reste: newReste
  });

  // 🧠 contribution utilisateur (cumulée, réouvrable)
  await setDoc(
    contribRef,
    {
      pseudo: user.displayName || 'Utilisateur',
      value: increment(value),
      isFinished: false, // 🔥 nouvelle contribution
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  // 🔓 accès discussion
  await setDoc(
    doc(db, SESSIONS_COLLECTION, sessionId, 'zikrContributions', user.uid),
    { hasContributed: true },
    { merge: true }
  );

  input.value = '';


  showModalFeedback(
    newReste === 0
      ? "📌 Objectif entièrement choisi. En attente des validations."
      : `✅ Contribution enregistrée.
  Il reste ${formatNumber(newReste)} à choisir.`,
    "success",
    4000
  );

  //await refreshDiscussionAccess();

}

function showModalFeedback(
  message,
  type = "info",
  duration = 2500
) {
  // Supprime l'ancien feedback
  const old = document.querySelector('.modal-feedback');
  if (old) old.remove();

  // Types autorisés
  const types = {
    success: { class: "success", icon: "✔️" },
    error: { class: "error", icon: "❌" },
    system: { class: "system", icon: "⚠️" },
    info: { class: "info", icon: "ℹ️" }
  };

  const conf = types[type] || types.info;

  // Création
  const feedback = document.createElement('div');
  feedback.className = `modal-feedback ${conf.class}`;
  feedback.innerHTML = `
    <span class="icon">${conf.icon}</span>
    <span class="message">${message}</span>
  `;

  document.body.appendChild(feedback);

  // Animation entrée
  requestAnimationFrame(() => {
    feedback.classList.add('show');
  });

  // Sortie
  setTimeout(() => {
    feedback.classList.remove('show');
    feedback.addEventListener(
      'transitionend',
      () => feedback.remove(),
      { once: true }
    );
  }, duration);
}


function openModal(html) {
  document.querySelectorAll('.modal').forEach(m => m.remove());
  document.body.classList.add("modal-open");

  const modal = document.createElement('div');
  modal.className = 'modal';

  modal.innerHTML = `
    <div class="modal-card">
      ${html}
    </div>
  `;

  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal(modal);
  });

  document.body.appendChild(modal);

  requestAnimationFrame(() => modal.classList.add('open'));

  return modal;
}


function closeModal(modal) {
  modal.classList.remove('open');

  setTimeout(() => {
    document.body.classList.remove("modal-open");
    modal.remove();
  }, 250);
}

/* ---------- Popup invitation: même système que création de session ---------- */


function openInviteCodeModal() {

  const modal = openModal(modalLayout({
    title: "Campagne privée",

    body: `
      <input id="inviteCodeInput" placeholder="Code d’invitation" />

      <p id="inviteError" style="color:red;min-height:20px;margin-top:8px"></p>
    `,

    footer: `
      <button id="validateInviteCodeBtn" class="btn btn-success">
        Rejoindre
      </button>
      <button id="closeInviteModal" class="btn close-modal-btn">
        Annuler
      </button>
    `
  }));

  modal.querySelector('#validateInviteCodeBtn').onclick = async () => {

    const code = modal.querySelector("#inviteCodeInput").value.trim();
    const user = auth.currentUser;

    if (!code) {
      showModalFeedback("Veuillez entrer un code.");
      return;
    }

    if (!user) {
      showModalFeedback("Vous devez être connecté.");
      return;
    }

    const q = query(collection(db, "sessions"), where("inviteCode", "==", code));
    const snap = await getDocs(q);

    if (snap.empty) {
      showModalFeedback("Code invalide.");
      return;
    }

    const sessionDoc = snap.docs[0];
    const sessionData = sessionDoc.data();

    if (sessionData.invitedEmails?.includes(user.email)) {
      showModalFeedback("Vous êtes déjà invité.");
      return;
    }

    await updateDoc(doc(db, "sessions", sessionDoc.id), {
      invitedEmails: arrayUnion(user.email)
    });

    showModalFeedback("Invitation acceptée 🎉");

    setTimeout(() => {
      closeModal(modal);
      loadSessions();
    }, 800);
  };
}
/* ---------- Ouverture depuis le bouton ---------- */


document.getElementById("joinWithCodeBtn")
  .addEventListener("click", openJoinMainModal);


function openJoinMainModal() {

  const modal = openModal(modalLayout({
    title: "Rejoindre",

    body: `
      <div class="join-options">

        <button id="joinCampaignBtn" class="btn btn-primary full">
          🔐 Une campagne privée
        </button>

        <button id="joinGroupBtnModal" class="btn btn-success full">
          👥 Un groupe
        </button>

      </div>
    `,

    footer: `
      <button id="closeJoinMain" class="btn close-modal-btn">Annuler</button>
    `
  }));

  modal.querySelector("#joinCampaignBtn").onclick = () => {
    closeModal(modal);
    openInviteCodeModal();
  };

  modal.querySelector("#joinGroupBtnModal").onclick = () => {
    closeModal(modal);
    openJoinGroupModal();
  };
}

searchInput.addEventListener("input", () => {
  const term = searchInput.value.toLowerCase();

  [...sessionsContainer.children].forEach(session => {
    const text = session.innerText.toLowerCase();
    session.style.display = text.includes(term) ? "block" : "none";
  });
});


document.getElementById("publicite").addEventListener("click", () => {
  showPage("publicitePage");
  showBackBtn();          // 🔥
  renderPublicite("projets");
});


document.getElementById("utilitaire").addEventListener("click", () => {
  showPage("utilitairePage");
  showBackBtn();          // 🔥
  renderUtilitaire("prieres");
});

const tabProjets = document.getElementById("tabProjets");
const tabVentes = document.getElementById("tabVentes");
const tabPartenaires = document.getElementById("tabPartenaires");

[tabProjets, tabVentes, tabPartenaires].forEach(tab => {
  tab.addEventListener("click", () => {
    [tabProjets, tabVentes, tabPartenaires].forEach(t => t.classList.remove("active"));
    tab.classList.add("active");

    if (tab === tabProjets) renderPublicite("projets");
    if (tab === tabVentes) renderPublicite("ventes");
    if (tab === tabPartenaires) renderPublicite("partenaires");
  });
});



let pubCarouselTimer = null;
let pubCarouselIndex = 0;
let pubCarouselTrack = null;
let pubCarouselTotal = 0;


function renderPublicite(type) {
  const container = document.getElementById("publiciteContent");
  container.innerHTML = "";
  container.classList.add("pub-carousel");

  const data = PUBLICITE_DATA[type] || [];
  if (!data.length) return;

  const track = document.createElement("div");
  track.className = "pub-carousel-track";

  data.forEach(item => {
    const card = document.createElement("div");
    card.className = "pub-card";

    card.innerHTML = `
      <div class="pub-image">
        <img src="${item.image}" alt="${item.title}">
      </div>
      <div class="pub-body">
        <h4>${item.title}</h4>
        <p>${item.description}</p>
        ${item.cta ? `<button class="btn btn-primary">${item.cta}</button>` : ""}
      </div>
    `;

    if (item.link) {
      card.onclick = () => window.open(item.link, "_blank");
    }

    track.appendChild(card);
  });

  // ⬅️➡️ boutons
  const prevBtn = document.createElement("button");
  prevBtn.className = "pub-nav-btn pub-nav-prev";
  prevBtn.innerHTML = "❮";

  const nextBtn = document.createElement("button");
  nextBtn.className = "pub-nav-btn pub-nav-next";
  nextBtn.innerHTML = "❯";

  prevBtn.onclick = () => moveCarousel(-1);
  nextBtn.onclick = () => moveCarousel(1);

  container.appendChild(track);
  container.appendChild(prevBtn);
  container.appendChild(nextBtn);

  // init
  pubCarouselIndex = 0;
  pubCarouselTrack = track;
  pubCarouselTotal = data.length;

  applyCarouselPosition();
  startPubCarousel();
  enableSwipe(container);
}

function moveCarousel(dir) {
  pubCarouselIndex += dir;

  if (pubCarouselIndex < 0) {
    pubCarouselIndex = pubCarouselTotal - 1;
  }

  if (pubCarouselIndex >= pubCarouselTotal) {
    pubCarouselIndex = 0;
  }

  applyCarouselPosition();
  restartPubCarousel();
}

function applyCarouselPosition() {
  pubCarouselTrack.style.transform =
    `translateX(-${pubCarouselIndex * 100}%)`;
}

function startPubCarousel() {
  stopPubCarousel();
  pubCarouselTimer = setInterval(() => {
    moveCarousel(1);
  }, 4000);
}

function stopPubCarousel() {
  if (pubCarouselTimer) {
    clearInterval(pubCarouselTimer);
    pubCarouselTimer = null;
  }
}

function restartPubCarousel() {
  stopPubCarousel();
  startPubCarousel();
}

function enableSwipe(container) {
  let startX = 0;
  let deltaX = 0;

  container.addEventListener("touchstart", e => {
    startX = e.touches[0].clientX;
    stopPubCarousel();
  }, { passive: true });

  container.addEventListener("touchmove", e => {
    deltaX = e.touches[0].clientX - startX;
  }, { passive: true });

  container.addEventListener("touchend", () => {
    if (Math.abs(deltaX) > 50) {
      moveCarousel(deltaX > 0 ? -1 : 1);
    }
    deltaX = 0;
    startPubCarousel();
  });
}


function renderUtilitaire(type) {
  const container = document.getElementById("utilitaireContent");
  container.innerHTML = "";

  const data = UTILITAIRE_DATA[type] || [];

  if (!data.length) {
    container.innerHTML = `<div class="empty-state">Aucun contenu disponible</div>`;
    return;
  }

  data.forEach(item => {
    const card = document.createElement("div");
    card.className = "util-card";

    card.innerHTML = `
      <div class="util-body">
        <h4>${item.title}</h4>
        <p class="util-desc">${item.description}</p>

        <div class="util-text">
          ${item.content.replace(/\n/g, "<br>")}
        </div>
      </div>
    `;

    container.appendChild(card);
  });

  container.scrollTo({ left: 0, behavior: "instant" });
}

document.querySelectorAll(".util-tabs .tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".util-tabs .tab-btn")
      .forEach(b => b.classList.remove("active"));

    btn.classList.add("active");
    renderUtilitaire(btn.dataset.type);
  });
});

// Chargement initial
renderUtilitaire("prieres");

//FIN UTILITAIRE 


const scrollTopBtn = document.getElementById('scrollTopBtn');
//const scrollDownBtn = document.getElementById('scrollDownBtn');

window.addEventListener('scroll', () => {
  const y = window.scrollY;
  const max = document.body.scrollHeight - window.innerHeight;


  // bouton bas → visible si on a scrollé
  scrollTopBtn.style.display = y > 100 ? 'flex' : 'none';
});

// ⬆️ remonter
scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});




async function loadProfile() {
  const user = auth.currentUser;
  if (!user) return;

  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists()) return;

  const data = snap.data();

  document.getElementById('profilePseudo').value = data.pseudo || '';
  document.getElementById('profileAvatarImg').src =
    data.photoURL || 'default.jpg';
}

function generatePseudo() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 14; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function sanitizePseudo(value) {
  return value
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 14);
}

profileEditionLink?.addEventListener("click", (e) => {
  e.preventDefault();
  loadProfile();
  openProfileCodeModal();

});


function openProfileCodeModal() {

  const modal = openModal(`
      <div>

          <button id="logoutFromProfile" class="logout-icon" title="Déconnexion">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="22"
        height="22"
        aria-hidden="true"
      >
        <!-- Porte -->
        <path d="M3 2h10v2H5v16h8v2H3z"/>
        <!-- Flèche -->
        <path d="M13 12l-4-4v3H7v2h2v3z"/>
        <!-- Personne -->
        <circle cx="17" cy="6" r="2"/>
        <path d="M15 22v-6l-2-2 1-1 3 3v6z"/>
      </svg>
    </button>
        <h3>Mon profil</h3>
      
        <div class="profile-avatar">
          <img id="profileAvatarImg" src="default.jpg" style="cursor:pointer">
          <label for="profileAvatarInput" class="change-avatar-btn">📷</label>
          <input type="file" id="profileAvatarInput" accept="image/*">
        </div>
      
        <label>Pseudo</label>
        <input id="profilePseudo" maxlength="14" />
      
        <p id="profileError"></p>

        <hr style="margin:16px 0">
      
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button id="saveProfileBtn" class="btn btn-success">Enregistrer</button>
          <button id="closeProfileModal" class="btn">Annuler</button>
        </div>

      </div>
    `);

  const avatarInput = modal.querySelector('#profileAvatarInput');
  const avatarImg = modal.querySelector('#profileAvatarImg');

  avatarInput.addEventListener('change', () => {
    const file = avatarInput.files[0];
    if (!file) return;

    const previewURL = URL.createObjectURL(file);
    avatarImg.src = previewURL;
  });
  avatarImg.onclick = () => avatarInput.click();


  modal.querySelector('#closeProfileModal').onclick = () => closeModal(modal);

  modal.querySelector('#saveProfileBtn').onclick = async () => {
    const user = auth.currentUser;
    if (!user) return;

    let pseudo = sanitizePseudo(
      document.getElementById('profilePseudo').value
    );

    if (!pseudo) {
      showModalFeedback("Pseudo invalide");
      return;
    }

    const avatarInput = document.getElementById('profileAvatarInput');
    const avatarFile = avatarInput.files[0];

    let photoURL = user.photoURL || 'default.jpg';

    if (avatarFile) {
      // ⚠️ temporaire : image locale (sera remplacée par Firebase Storage plus tard)
      photoURL = document.getElementById('profileAvatarImg').src;
    }

    await updateProfile(user, {
      displayName: pseudo,
      photoURL
    });

    await updateDoc(doc(db, 'users', user.uid), {
      pseudo,
      photoURL,
      updatedAt: serverTimestamp()
    });

    showModalFeedback('Profil mis à jour ✅');
  };


  modal.querySelector('#logoutFromProfile').onclick = () => {
    const modalConfirm = openModal(`
      <div>
        <h3>Déconnexion</h3>
        <p>Vous voulez vous déconnecter ?</p>
  
        <hr style="margin:16px 0">

        <div style="display:flex;gap:8px;margin-top:16px;">
          <button id="confirmLogout" class="btn btn-danger">Me déconnecter</button>
          <button id="cancelLogout" class="btn">Annuler</button>
        </div>
      </div>
    `);

    document.getElementById('confirmLogout').onclick = async () => {


      await signOut(auth);
      showModalFeedback('Déconnexion réussie!', 'success');

      refreshMenuUserAvatar(); // 👈 ici

      closeModal(modalConfirm);
      showPage('home');

      hideBottomBar();


    };

    document.getElementById('cancelLogout').onclick = () => closeModal(modalConfirm);
  };



}


function openConfirmModal({
  title = "Confirmation",
  message = "Êtes-vous sûr ?",
  confirmText = "Confirmer",
  cancelText = "Annuler",
  danger = false,
  onConfirm
}) {
  const modal = openModal(`
    <div>
      <h3>${title}</h3>
      <p style="margin-top:8px">${message}</p>

      <hr style="margin:16px 0">

      <div style="display:flex;gap:8px;margin-top:12px;">
        <button id="confirmOk" class="btn ${danger ? 'btn-danger' : 'btn-success'}">
          ${confirmText}
        </button>
        <button id="confirmCancel" class="btn">
          ${cancelText}
        </button>
      </div>
    </div>
  `);


  modal.querySelector('#confirmCancel').onclick = () => closeModal(modal);

  modal.querySelector('#confirmOk').onclick = async () => {
    closeModal(modal);
    await onConfirm?.();
  };
}


function refreshMenuUserAvatar(user) {
  const avatarImg = document.querySelector('#menuUserAvatar img');
  if (!avatarImg) return;

  if (user && user.photoURL) {
    avatarImg.src = user.photoURL;
  } else {
    avatarImg.src = 'default.jpg'; // avatar par défaut
  }
}


async function userHasJuzInSession(sessionId, userId) {
  const snap = await getDocs(
    query(
      collection(db, SESSIONS_COLLECTION, sessionId, "juz"),
      where("assignedTo", "==", userId)
    )
  );
  return !snap.empty;
}



function formatMessageDate(ts) {
  if (!ts) return "";

  const d = ts.toDate();
  const now = new Date();

  const diffTime = now - d;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  const weekday = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  // Aujourd’hui → heure
  if (diffDays === 0) {
    return d.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  // Hier
  if (diffDays === 1) return "Hier";

  // Dans la semaine
  if (diffDays < 7) {
    return weekday[d.getDay()];
  }

  // Sinon → JJ/MM/AAAA
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
}

async function loadMessages(sessionId, containerId = "messagesList") {

  if (!(await userCanAccessDiscussion(currentSession))) return;

  if (unsubscribeMessages) {
    unsubscribeMessages();
    unsubscribeMessages = null;
  }

  const list = document.getElementById(containerId);
  if (!list) {
    console.error("❌ Container messages introuvable :", containerId);
    return;
  }

  const q = query(
    collection(db, SESSIONS_COLLECTION, sessionId, "messages"),
    orderBy("createdAt", "asc")
  );

  unsubscribeMessages = onSnapshot(q, snap => {
    renderMessagesIntoList(list, snap);
  });
}

function initGridDelegation() {
  el.grid.addEventListener("click", handleGridClick);
}

function handleGridClick(e) {
  const toggleBtn = e.target.closest(".toggle-contribs");
  if (!toggleBtn) return;

  e.stopPropagation();

  const card = toggleBtn.closest(".card");
  const box = card.querySelector(".zikr-contribs");

  const isOpen = toggleBtn.getAttribute("aria-expanded") === "true";

  toggleBtn.setAttribute("aria-expanded", String(!isOpen));
  box.classList.toggle("hidden", isOpen);
}


function initSessionTabs(session) {
  const grid = document.getElementById("grid");
  initGridDelegation()
;  const zikrView = document.getElementById("zikrView");

  // reset
  grid.classList.add("hidden");
  zikrView.classList.add("hidden");

  if (session.typeCampagne === 'coran') {
    grid.classList.remove("hidden");      // ✅ OBLIGATOIRE
  }

  if (session.typeCampagne === 'zikr') {
    zikrView.classList.remove("hidden");  // ✅ déjà OK
  }
}


function showBottomBar() {
  el.bottomActionBtn.style.display = 'flex';
}

function hideBottomBar() {
  el.bottomActionBtn.style.display = 'none';
}

/*
async function loadGroupMembers(group, details) {
  const tbody = details.querySelector(".members-table tbody");
  tbody.innerHTML = "";
  const members = await getGroupMembersFull(group);
  const preview = members.slice(0,3);

  for (const uid of preview) {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) continue;

    const user = snap.data();
    const isAdmin = Array.isArray(group.admins) && group.admins.includes(uid);
    const canEdit = isGroupAdmin(group);

    const isSelf = user.uid === auth.currentUser.uid;

    const adminCount = group.members
      .filter(m => m.role === "admin")
      .length;

    const isTargetAdmin = user.role === "admin";

    const canRemove =
      isGroupAdmin(group) &&
      !isSelf &&
      (
        !isTargetAdmin || adminCount > 1
      );




    const tr = document.createElement("tr");
    tr.className = "swipe-row";

    tr.innerHTML = `
    <td colspan="3">
      <div class="swipe-wrapper">
       
      ${canEdit ? `
          <div class="swipe-action swipe-left">
            <button class="edit-role"><i class="fa-solid fa-pen"></i></button>
          </div>
      ` : ""}
      ${canRemove ? `
         <div class="swipe-action swipe-right">
           <button class="remove-member"><i class="fa-solid fa-trash"></i></button>
        </div>
` : ""}
        <div class="swipe-content">
          <div class="member-col pseudo">${user.pseudo || "—"}</div>
         <!-- <div class="member-col email">${user.email || "—"}</div>-->
          <div class="member-col role">
            <span class="badge ${isAdmin ? "admin" : "member"}">
              ${isAdmin ? "Admin" : "Membre"}
            </span>
          </div>
          <div class="member-col actions-placeholder"></div>
        </div>

      </div>
    </td>
  `;

    // 🔧 EVENTS
    tr.querySelector(".edit-role")?.addEventListener("click", () => {
      openEditMemberRoleModal(group, uid, isAdmin);
    });

    tr.querySelector(".remove-member")?.addEventListener("click", () => {
      openConfirmModal({
        title: "Supprimer le membre",
        message: "Ce membre sera retiré du groupe.",
        danger: true,
        onConfirm: async () => {
          await updateDoc(doc(db, "groups", group.id), {
            members: group.members.filter(id => id !== uid),
            admins: group.admins.filter(id => id !== uid)
          });
          showModalFeedback("Membre supprimé ✅", "success");
        }
      });
    });

    tbody.appendChild(tr);
  }

  if (!tbody.children.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3">Aucun membre</td>
      </tr>
    `;
  }




}
*/

async function loadGroupMembers(group, details) {

  const tbody = details.querySelector(".members-table tbody");
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="3">Chargement…</td></tr>`;

  try {

    // 👇 récupération unique depuis le cache global
    const members = await getGroupMembersFull(group);

    // ⭐ PREVIEW UNIQUEMENT (3 max)
    const preview = members.slice(0, 3);

    tbody.innerHTML = "";

    preview.forEach(user => {

      const isAdmin = user.role === "admin";
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td colspan="3">
          <div class="member-row-preview">
            <div class="member-col pseudo">${user.pseudo}</div>

            <div class="member-col role">
              <span class="badge ${isAdmin ? "admin" : "member"}">
                ${isAdmin ? "Admin" : "Membre"}
              </span>
            </div>
          </div>
        </td>
      `;

      tbody.appendChild(tr);
    });

    // 👉 Indication s’il y a plus
    if (members.length > 3) {
      const more = document.createElement("tr");
      more.innerHTML = `
        <td colspan="3" class="more-members">
          + ${members.length - 3} autre(s)… (voir détails)
        </td>
      `;
      tbody.appendChild(more);
    }

  } catch (e) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3">Erreur chargement des membres</td>
      </tr>
    `;
    console.error(e);
  }
} 
function enable_Swipe() {
  document.querySelectorAll(".swipe-content").forEach(el => {
    let startX = 0;

    el.addEventListener("touchstart", e => {
      startX = e.touches[0].clientX;
    });

    el.addEventListener("touchend", e => {
      const endX = e.changedTouches[0].clientX;
      const diff = endX - startX;

      // 👉 Swipe vers droite = Supprimer
      if (diff > 60) {
        el.style.transform = "translateX(120px)";
      }

      // 👉 Swipe vers gauche = Modifier
      if (diff < -60) {
        el.style.transform = "translateX(-120px)";
      }

      // Petit swipe → reset
      if (Math.abs(diff) < 60) {
        el.style.transform = "translateX(0)";
      }
    });
  });
}

function openEditMemberRoleModal(group, uid, isAdmin) {
  const modal = openModal(`
    <div>
      <h3>Modifier le rôle</h3>

      <select id="editRole">
        <option value="member">Membre</option>
        <option value="admin">Admin</option>
      </select>

      <hr>

      <div style="display:flex;gap:8px">
        <button id="saveRole" class="btn btn-success">Enregistrer</button>
        <button id="cancelRole" class="btn">Annuler</button>
      </div>
    </div>
  `);

  modal.querySelector("#editRole").value = isAdmin ? "admin" : "member";

  modal.querySelector("#cancelRole").onclick = () => closeModal(modal);

  modal.querySelector("#saveRole").onclick = async () => {
    const newRole = modal.querySelector("#editRole").value;

    if (newRole === "admin" && group.admins.length >= 3 && !isAdmin) {
      showModalFeedback("❌ Maximum 3 admins", "error");
      return;
    }

    const ref = doc(db, "groups", group.id);

    if (newRole === "admin") {
      await updateDoc(ref, { admins: arrayUnion(uid) });
    } else {
      await updateDoc(ref, {
        admins: group.admins.filter(id => id !== uid)
      });
    }

    closeModal(modal);
    showModalFeedback("Rôle mis à jour ✅", "success");
  };
}

/*
const consentCheckbox = document.getElementById('consent');

if (!consentCheckbox.checked) {
  showModalFeedback(
    "❌ Vous devez accepter l’utilisation de vos données personnelles pour continuer.",
    "error"
  );
  return;
}
*/