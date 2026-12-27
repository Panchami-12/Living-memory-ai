import { apiFetch } from "./apiFetch";
import { AuthenticatedImage, AuthenticatedAudio } from "./AuthenticatedMedia";
import { useCallback, useEffect, useState } from "react";
import "./App.css";
import "./DashboardLayout.css";
import "./Theme.css";
import "./FamilyDashboardLogin.css";

import TimeCapsules from "./TimeCapsules";
import VoiceRecorder from "./VoiceRecorder";
import GrandparentsMode from "./GrandparentsMode";
const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8001";
const TTS_API = import.meta.env.VITE_TTS_API_URL || "http://127.0.0.1:8002";

// Display photo analysis that has been saved with a memory.
function SavedPhotoMetadata({ memory }) {
  const hasCoordinates =
    memory.photo_latitude !== null &&
    memory.photo_latitude !== undefined &&
    memory.photo_longitude !== null &&
    memory.photo_longitude !== undefined;

  const hasDetails =
    hasCoordinates ||
    memory.photo_location_text ||
    memory.photo_capture_date ||
    memory.photo_camera_make ||
    memory.photo_camera_model;

  if (!hasDetails) return null;

  const latitude = hasCoordinates ? Number(memory.photo_latitude) : null;
  const longitude = hasCoordinates ? Number(memory.photo_longitude) : null;
  const mapUrl = hasCoordinates
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
    : null;

  return (
    <div className="photo-metadata saved-photo-metadata">
      <h4>📍 Saved Photo Details</h4>
      {memory.photo_location_text && (
        <p>
          <strong>Location:</strong> {memory.photo_location_text}
        </p>
      )}
      {memory.photo_capture_date && (
        <p>
          <strong>Capture date:</strong> {memory.photo_capture_date}
        </p>
      )}
      {hasCoordinates && (
        <>
          <p>
            <strong>Coordinates:</strong> {latitude.toFixed(6)},{" "}
            {longitude.toFixed(6)}
          </p>
          <a href={mapUrl} target="_blank" rel="noreferrer">
            View saved location on map ↗
          </a>
        </>
      )}
      {(memory.photo_camera_make || memory.photo_camera_model) && (
        <p>
          <strong>Camera:</strong>{" "}
          {[memory.photo_camera_make, memory.photo_camera_model]
            .filter(Boolean)
            .join(" ")}
        </p>
      )}
      {memory.photo_gps_source && (
        <small>Location source: {memory.photo_gps_source}</small>
      )}
    </div>
  );
}
function App() {
  // =====================================================
  // AUTH
  // =====================================================

  const [loggedIn, setLoggedIn] = useState(
    localStorage.getItem("loggedIn") === "true",
  );
  const [hiddenFromProfileIds, setHiddenFromProfileIds] = useState([]);
  const [showSignup, setShowSignup] = useState(false);

  const [authEmail, setAuthEmail] = useState(
    localStorage.getItem("email") || "",
  );

  const [authUsername, setAuthUsername] = useState(
    localStorage.getItem("username") || "",
  );
  const [authPassword, setAuthPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  // FAMILY LOGIN
  const [accountType, setAccountType] = useState(
    localStorage.getItem("account_type") || "owner",
  );
  const [familyOwnerEmail, setFamilyOwnerEmail] = useState(
    localStorage.getItem("email") || "",
  );
  const [familyProfiles, setFamilyProfiles] = useState([]);
  const [selectedFamilyProfileId, setSelectedFamilyProfileId] = useState("");
  const [familyLoginPin, setFamilyLoginPin] = useState("");
  const [familyLoginMessage, setFamilyLoginMessage] = useState("");
  const [familyProfilesLoading, setFamilyProfilesLoading] = useState(false);
  const [familyLoginLoading, setFamilyLoginLoading] = useState(false);
  const [showFamilyDashboardLogin, setShowFamilyDashboardLogin] =
    useState(false);
  const [userId, setUserId] = useState(
    Number(localStorage.getItem("user_id")) || null,
  );

  // =====================================================
  // MEMORY
  // =====================================================

  const [memories, setMemories] = useState([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [memoryType, setMemoryType] = useState("personal");
  const [memoryTypeFilter, setMemoryTypeFilter] = useState("");
  const [dateFromFilter, setDateFromFilter] = useState("");
  const [dateToFilter, setDateToFilter] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState("");

  const [saving, setSaving] = useState(false);
  const [memoryMessage, setMemoryMessage] = useState("");

  // =====================================================
  // IMAGE
  // =====================================================

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [photoMetadata, setPhotoMetadata] = useState(null);
  const [checkingPhotoMetadata, setCheckingPhotoMetadata] = useState(false);
  const [photoMetadataError, setPhotoMetadataError] = useState("");
  // =====================================================
  // AUDIO
  // =====================================================

  const [selectedAudio, setSelectedAudio] = useState(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);

  // =====================================================
  // EDIT
  // =====================================================

  const [editingMemoryId, setEditingMemoryId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editMemoryType, setEditMemoryType] = useState("personal");
  const [editProfileId, setEditProfileId] = useState("");
  const [editHiddenFromProfileIds, setEditHiddenFromProfileIds] = useState([]);
  const [editLoading, setEditLoading] = useState(false);

  // =====================================================
  // AI CHAT
  // =====================================================

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loadingAI, setLoadingAI] = useState(false);
  const [chatProfileId, setChatProfileId] = useState("");
  // =====================================================
  // RELATIONSHIP PROFILES
  // =====================================================

  const [profiles, setProfiles] = useState([]);
  const [activeProfileFilter, setActiveProfileFilter] = useState(null);
  const [timelineProfileId, setTimelineProfileId] = useState("");
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [lifeStories, setLifeStories] = useState({});
  const [lifeStoryLoadingId, setLifeStoryLoadingId] = useState(null);
  const [lifeStoryErrors, setLifeStoryErrors] = useState({});
  const [profileName, setProfileName] = useState("");
  const [profileRelationship, setProfileRelationship] = useState("");
  const [profileDescription, setProfileDescription] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState(null);
  const [deletingProfile, setDeletingProfile] = useState(false);
  // FAMILY PROFILE PIN MANAGEMENT
  const [pinProfileId, setPinProfileId] = useState(null);
  const [familyPin, setFamilyPin] = useState("");
  const [confirmFamilyPin, setConfirmFamilyPin] = useState("");
  const [familyPinError, setFamilyPinError] = useState("");
  const [familyPinSaving, setFamilyPinSaving] = useState(false);
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // =====================================================
  // LANGUAGE
  // =====================================================

  const [language, setLanguage] = useState(
    localStorage.getItem("language") || "English",
  );

  const languages = [
    {
      name: "English",
      code: "en",
      native: "English",
    },
    {
      name: "Kannada",
      code: "kn",
      native: "ಕನ್ನಡ",
    },
    {
      name: "Hindi",
      code: "hi",
      native: "हिन्दी",
    },
    {
      name: "Tamil",
      code: "ta",
      native: "தமிழ்",
    },
    {
      name: "Malayalam",
      code: "ml",
      native: "മലയാളം",
    },
  ];

  // =====================================================
  // TRANSLATIONS
  // =====================================================

  const translations = {
    English: {
      mainNavigation: "Main navigation",
      hideFrom: "Hide from",
      myAccount: "My account",
      currentAccountFallback: "Current account",
      home: "Home",
      features: "Features",
      memories: "Memories",
      about: "About",
      logout: "Logout",

      welcome: "Welcome back",
      startJourney: "Start your memory journey",
      preserveStory: "Preserve Your Story",
      welcomeText: "Keep your precious memories safe and talk to them anytime.",
      createAccount: "Create Your Account",
      createText:
        "Create a private space for your stories, photos and voice memories.",

      login: "Login →",
      creating: "Creating...",
      loggingIn: "Logging in...",
      signup: "Don't have an account? Sign up",
      alreadyAccount: "Already have an account? Login",

      aiPowered: "AI Powered Memory Keeper",
      heroTitle: "Your Memories. Your Legacy.",
      heroText:
        "Living Memory AI helps you preserve your precious memories, stories, photos and voices in one secure place and lets you relive them anytime.",

      getStarted: "Get Started →",
      learnMore: "▶ Learn More",

      preserveMoments: "Preserve the moments",
      thatMatter: "that matter most.",

      aiMemoryChat: "AI Memory Chat",
      askPast: "Ask about your past.",

      voiceMemoryCard: "Voice Memory",
      recordMoments: "Record precious moments.",

      photoMemoryCard: "Photo Memory",
      keepVisual: "Keep memories visual.",

      privateMemories: "Private Memories",
      secureAlways: "Secure. Private. Always yours.",

      featuresTitle: "Everything Your Memories Need",

      textMemories: "Text Memories",
      textMemoriesDesc:
        "Write down your thoughts, stories and special moments.",

      photoMemories: "Photo Memories",
      photoMemoriesDesc: "Upload and store photos safely with your memories.",

      voiceMemories: "Voice Memories",
      voiceMemoriesDesc: "Record your precious words and conversations.",

      aiChat: "AI Chat",
      aiChatDesc: "Talk with your memories using AI and revisit the past.",

      smartSearch: "Smart Search",
      smartSearchDesc: "Find your memories quickly using keywords.",

      secure: "Secure & Private",
      secureDesc: "Your memories stay connected to your personal account.",

      memoriesSaved: "Memories Saved",
      memoryFormats: "Memory Formats",
      memoryAssistant: "Memory Assistant",
      storyAvailable: "Your Story Available",

      talkMemories: "Talk to Your Memories",
      aiResponses: "AI responses:",
      askPlaceholder: "Ask something about your memories...",
      askAI: "Ask Living Memory AI",
      thinking: "Thinking...",
      askAnything: "Ask me anything about your saved memories.",

      findMemory: "Find a Memory",
      searchPlaceholder: "Search your memories...",
      noResults: "No matching memories found.",
      searchResultsFor: "Results for",

      saveMemory: "Save a New Memory",
      titlePlaceholder: "Give your memory a title...",
      memoryPlaceholder: "Write your memory here...",
      addPhoto: "📸 Add a Photo",
      removePhoto: "❌ Remove Photo",
      save: "Save Memory 💜",
      saving: "Saving...",

      myMemories: "My Memories",
      refresh: "🔄 Refresh",
      waiting: "Your memory collection is waiting ✨",
      firstMemory: "Save your first special moment above.",

      edit: "✏️ Edit",
      delete: "🗑️ Delete",
      editMemory: "✏️ Edit Memory",
      saveChanges: "💾 Save Changes",
      cancel: "Cancel",

      titleLabel: "Title",
      memoryTypeLabel: "Memory Type",
      memoryLabel: "Memory",
      voiceMemoryLabel: "Voice Memory",

      aboutTitle: "🌟 About Living Memory AI",
      aboutText:
        "A personal digital space where your stories, photos and voice memories can be preserved and explored through AI.",

      memoryStorage: "Memory Storage",
      memoryStorageDesc: "Save important personal memories.",

      voiceMemory: "Voice Memory",
      voiceMemoryDesc: "Speak your memories instead of typing.",

      photoMemory: "Photo Memories",
      photoMemoryDesc: "Attach photos to meaningful moments.",

      aiConversation: "AI Conversation",
      aiConversationDesc: "Ask questions about your saved memories.",

      memoriesLive: "Memories live forever.",
      footerCopy: "© 2026 Living Memory AI — Your memories, your story.",

      personal: "Personal",
      college: "College",
      family: "Family",
      friends: "Friends",
      achievement: "Achievement",
      project: "Project",
      food: "Food",
      travel: "Travel",
      other: "Other",

      email: "Email",
      password: "Password",
      username: "Username",

      you: "You",

      quickQuestions: [
        "What project am I currently working on?",
        "Tell me about my college journey.",
        "What are some important things I have saved?",
      ],

      voiceRecorded: "🎤 Voice recorded. Save the memory.",

      voiceReady: "🎤 Voice recording ready to save.",
    },

    Kannada: {
      mainNavigation: "ಮುಖ್ಯ ನ್ಯಾವಿಗೇಶನ್",
      hideFrom: "ಇವರಿಂದ ಮರೆಮಾಡಿ",
      myAccount: "ನನ್ನ ಖಾತೆ",
      currentAccountFallback: "ಪ್ರಸ್ತುತ ಖಾತೆ",
      home: "ಮುಖಪುಟ",
      features: "ವೈಶಿಷ್ಟ್ಯಗಳು",
      memories: "ನೆನಪುಗಳು",
      about: "ನಮ್ಮ ಬಗ್ಗೆ",
      logout: "ಲಾಗ್ ಔಟ್",

      welcome: "ಮತ್ತೆ ಸ್ವಾಗತ",
      startJourney: "ನಿಮ್ಮ ನೆನಪಿನ ಪ್ರಯಾಣ ಪ್ರಾರಂಭಿಸಿ",
      preserveStory: "ನಿಮ್ಮ ಕಥೆಯನ್ನು ಉಳಿಸಿ",
      welcomeText:
        "ನಿಮ್ಮ ಅಮೂಲ್ಯ ನೆನಪುಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಿ ಮತ್ತು ಯಾವಾಗ ಬೇಕಾದರೂ ಅವುಗಳೊಂದಿಗೆ ಮಾತನಾಡಿ.",
      createAccount: "ಖಾತೆ ರಚಿಸಿ",
      createText:
        "ನಿಮ್ಮ ಕಥೆಗಳು, ಫೋಟೋಗಳು ಮತ್ತು ಧ್ವನಿ ನೆನಪುಗಳಿಗಾಗಿ ಖಾಸಗಿ ಸ್ಥಳವನ್ನು ರಚಿಸಿ.",

      login: "ಲಾಗಿನ್ →",
      creating: "ರಚಿಸಲಾಗುತ್ತಿದೆ...",
      loggingIn: "ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ...",
      signup: "ಖಾತೆ ಇಲ್ಲವೇ? ಸೈನ್ ಅಪ್ ಮಾಡಿ",
      alreadyAccount: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ? ಲಾಗಿನ್ ಮಾಡಿ",

      aiPowered: "AI ಆಧಾರಿತ ನೆನಪು ಸಂರಕ್ಷಕ",
      heroTitle: "ನಿಮ್ಮ ನೆನಪುಗಳು. ನಿಮ್ಮ ಪರಂಪರೆ.",
      heroText:
        "Living Memory AI ನಿಮ್ಮ ಅಮೂಲ್ಯ ನೆನಪುಗಳು, ಕಥೆಗಳು, ಫೋಟೋಗಳು ಮತ್ತು ಧ್ವನಿಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.",

      getStarted: "ಪ್ರಾರಂಭಿಸಿ →",
      learnMore: "▶ ಇನ್ನಷ್ಟು ತಿಳಿಯಿರಿ",

      preserveMoments: "ಅಮೂಲ್ಯ ಕ್ಷಣಗಳನ್ನು ಉಳಿಸಿ",
      thatMatter: "ಅವು ನಿಮಗೆ ಸದಾ ನೆನಪಾಗಿರಲಿ.",

      aiMemoryChat: "AI ನೆನಪು ಚಾಟ್",
      askPast: "ನಿಮ್ಮ ಹಿಂದಿನ ಬಗ್ಗೆ ಕೇಳಿ.",

      voiceMemoryCard: "ಧ್ವನಿ ನೆನಪು",
      recordMoments: "ಅಮೂಲ್ಯ ಕ್ಷಣಗಳನ್ನು ದಾಖಲಿಸಿ.",

      photoMemoryCard: "ಫೋಟೋ ನೆನಪು",
      keepVisual: "ನೆನಪುಗಳನ್ನು ಚಿತ್ರಗಳಾಗಿ ಉಳಿಸಿ.",

      privateMemories: "ಖಾಸಗಿ ನೆನಪುಗಳು",
      secureAlways: "ಸುರಕ್ಷಿತ. ಖಾಸಗಿ. ಯಾವಾಗಲೂ ನಿಮ್ಮದು.",

      featuresTitle: "ನಿಮ್ಮ ನೆನಪುಗಳಿಗೆ ಬೇಕಾದ ಎಲ್ಲವೂ",

      textMemories: "ಪಠ್ಯ ನೆನಪುಗಳು",
      textMemoriesDesc:
        "ನಿಮ್ಮ ಆಲೋಚನೆಗಳು, ಕಥೆಗಳು ಮತ್ತು ವಿಶೇಷ ಕ್ಷಣಗಳನ್ನು ಬರೆಯಿರಿ.",

      photoMemories: "ಫೋಟೋ ನೆನಪುಗಳು",
      photoMemoriesDesc: "ನಿಮ್ಮ ನೆನಪುಗಳೊಂದಿಗೆ ಫೋಟೋಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಿ.",

      voiceMemories: "ಧ್ವನಿ ನೆನಪುಗಳು",
      voiceMemoriesDesc: "ನಿಮ್ಮ ಅಮೂಲ್ಯ ಮಾತುಗಳು ಮತ್ತು ಸಂಭಾಷಣೆಗಳನ್ನು ದಾಖಲಿಸಿ.",

      aiChat: "AI ಚಾಟ್",
      aiChatDesc: "AI ಮೂಲಕ ನಿಮ್ಮ ನೆನಪುಗಳೊಂದಿಗೆ ಮಾತನಾಡಿ.",

      smartSearch: "ಸ್ಮಾರ್ಟ್ ಹುಡುಕಾಟ",
      smartSearchDesc: "ಕೀವರ್ಡ್‌ಗಳ ಮೂಲಕ ನಿಮ್ಮ ನೆನಪುಗಳನ್ನು ವೇಗವಾಗಿ ಹುಡುಕಿ.",

      secure: "ಸುರಕ್ಷಿತ ಮತ್ತು ಖಾಸಗಿ",
      secureDesc: "ನಿಮ್ಮ ನೆನಪುಗಳು ನಿಮ್ಮ ಖಾಸಗಿ ಖಾತೆಯಲ್ಲೇ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.",

      memoriesSaved: "ಉಳಿಸಿದ ನೆನಪುಗಳು",
      memoryFormats: "ನೆನಪಿನ ಸ್ವರೂಪಗಳು",
      memoryAssistant: "ನೆನಪು ಸಹಾಯಕ",
      storyAvailable: "ನಿಮ್ಮ ಕಥೆ ಲಭ್ಯವಿದೆ",

      talkMemories: "ನಿಮ್ಮ ನೆನಪುಗಳೊಂದಿಗೆ ಮಾತನಾಡಿ",
      aiResponses: "AI ಉತ್ತರಗಳು:",
      askPlaceholder: "ನಿಮ್ಮ ನೆನಪುಗಳ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ...",
      askAI: "Living Memory AI ಅನ್ನು ಕೇಳಿ",
      thinking: "ಯೋಚಿಸುತ್ತಿದೆ...",
      askAnything: "ನಿಮ್ಮ ಉಳಿಸಿದ ನೆನಪುಗಳ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ.",

      findMemory: "ನೆನಪು ಹುಡುಕಿ",
      searchPlaceholder: "ನಿಮ್ಮ ನೆನಪುಗಳನ್ನು ಹುಡುಕಿ...",
      noResults: "ಯಾವುದೇ ನೆನಪುಗಳು ಕಂಡುಬಂದಿಲ್ಲ.",
      searchResultsFor: "ಫಲಿತಾಂಶಗಳು",

      saveMemory: "ಹೊಸ ನೆನಪು ಉಳಿಸಿ",
      titlePlaceholder: "ನಿಮ್ಮ ನೆನಪಿಗೆ ಶೀರ್ಷಿಕೆ ನೀಡಿ...",
      memoryPlaceholder: "ನಿಮ್ಮ ನೆನಪನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ...",
      addPhoto: "📸 ಫೋಟೋ ಸೇರಿಸಿ",
      removePhoto: "❌ ಫೋಟೋ ತೆಗೆದುಹಾಕಿ",
      save: "ನೆನಪು ಉಳಿಸಿ 💜",
      saving: "ಉಳಿಸಲಾಗುತ್ತಿದೆ...",

      myMemories: "ನನ್ನ ನೆನಪುಗಳು",
      refresh: "🔄 ರಿಫ್ರೆಶ್",
      waiting: "ನಿಮ್ಮ ನೆನಪುಗಳ ಸಂಗ್ರಹ ಕಾಯುತ್ತಿದೆ ✨",
      firstMemory: "ಮೇಲೆ ನಿಮ್ಮ ಮೊದಲ ವಿಶೇಷ ಕ್ಷಣವನ್ನು ಉಳಿಸಿ.",

      edit: "✏️ ಸಂಪಾದಿಸಿ",
      delete: "🗑️ ಅಳಿಸಿ",
      editMemory: "✏️ ನೆನಪು ಸಂಪಾದಿಸಿ",
      saveChanges: "💾 ಬದಲಾವಣೆ ಉಳಿಸಿ",
      cancel: "ರದ್ದುಮಾಡಿ",

      titleLabel: "ಶೀರ್ಷಿಕೆ",
      memoryTypeLabel: "ನೆನಪಿನ ಪ್ರಕಾರ",
      memoryLabel: "ನೆನಪು",
      voiceMemoryLabel: "ಧ್ವನಿ ನೆನಪು",

      aboutTitle: "🌟 Living Memory AI ಬಗ್ಗೆ",
      aboutText:
        "ನಿಮ್ಮ ಕಥೆಗಳು, ಫೋಟೋಗಳು ಮತ್ತು ಧ್ವನಿ ನೆನಪುಗಳನ್ನು AI ಮೂಲಕ ಉಳಿಸಿ ಮತ್ತು ಅನುಭವಿಸುವ ವೈಯಕ್ತಿಕ ಡಿಜಿಟಲ್ ಸ್ಥಳ.",

      memoryStorage: "ನೆನಪು ಸಂಗ್ರಹ",
      memoryStorageDesc: "ಮುಖ್ಯ ವೈಯಕ್ತಿಕ ನೆನಪುಗಳನ್ನು ಉಳಿಸಿ.",

      voiceMemory: "ಧ್ವನಿ ನೆನಪು",
      voiceMemoryDesc: "ಟೈಪ್ ಮಾಡುವ ಬದಲು ನಿಮ್ಮ ನೆನಪುಗಳನ್ನು ಮಾತನಾಡಿ.",

      photoMemory: "ಫೋಟೋ ನೆನಪುಗಳು",
      photoMemoryDesc: "ಅರ್ಥಪೂರ್ಣ ಕ್ಷಣಗಳಿಗೆ ಫೋಟೋಗಳನ್ನು ಸೇರಿಸಿ.",

      aiConversation: "AI ಸಂಭಾಷಣೆ",
      aiConversationDesc: "ನಿಮ್ಮ ಉಳಿಸಿದ ನೆನಪುಗಳ ಬಗ್ಗೆ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ.",

      memoriesLive: "ನೆನಪುಗಳು ಸದಾ ಜೀವಂತವಾಗಿರುತ್ತವೆ.",

      footerCopy: "© 2026 Living Memory AI — ನಿಮ್ಮ ನೆನಪುಗಳು, ನಿಮ್ಮ ಕಥೆ.",

      personal: "ವೈಯಕ್ತಿಕ",
      college: "ಕಾಲೇಜು",
      family: "ಕುಟುಂಬ",
      friends: "ಸ್ನೇಹಿತರು",
      achievement: "ಸಾಧನೆ",
      project: "ಪ್ರಾಜೆಕ್ಟ್",
      food: "ಆಹಾರ",
      travel: "ಪ್ರಯಾಣ",
      other: "ಇತರೆ",

      email: "ಇಮೇಲ್",
      password: "ಪಾಸ್‌ವರ್ಡ್",
      username: "ಬಳಕೆದಾರ ಹೆಸರು",

      you: "ನೀವು",

      quickQuestions: [
        "ನಾನು ಪ್ರಸ್ತುತ ಯಾವ ಪ್ರಾಜೆಕ್ಟ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತಿದ್ದೇನೆ?",
        "ನನ್ನ ಕಾಲೇಜು ಪ್ರಯಾಣದ ಬಗ್ಗೆ ಹೇಳಿ.",
        "ನಾನು ಉಳಿಸಿರುವ ಕೆಲವು ಪ್ರಮುಖ ವಿಷಯಗಳು ಯಾವುವು?",
      ],

      voiceRecorded: "🎤 ಧ್ವನಿ ದಾಖಲಾಗಿದೆ. ನೆನಪನ್ನು ಉಳಿಸಿ.",

      voiceReady: "🎤 ಧ್ವನಿ ದಾಖಲೆ ಉಳಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.",
    },

    Hindi: {
      mainNavigation: "मुख्य नेविगेशन",
      hideFrom: "इनसे छिपाएं",
      myAccount: "मेरा खाता",
      currentAccountFallback: "वर्तमान खाता",
      home: "होम",
      features: "फीचर्स",
      memories: "यादें",
      about: "हमारे बारे में",
      logout: "लॉग आउट",

      welcome: "वापसी पर स्वागत है",
      startJourney: "अपनी यादों की यात्रा शुरू करें",
      preserveStory: "अपनी कहानी सुरक्षित रखें",
      welcomeText: "अपनी अनमोल यादों को सुरक्षित रखें और उनसे कभी भी बात करें।",
      createAccount: "खाता बनाएं",
      createText:
        "अपनी कहानियों, तस्वीरों और आवाज़ की यादों के लिए एक निजी स्थान बनाएं।",

      login: "लॉगिन →",
      creating: "बनाया जा रहा है...",
      loggingIn: "लॉगिन हो रहा है...",
      signup: "खाता नहीं है? साइन अप करें",
      alreadyAccount: "पहले से खाता है? लॉगिन करें",

      aiPowered: "AI पावर्ड मेमोरी कीपर",
      heroTitle: "आपकी यादें। आपकी विरासत।",
      heroText:
        "Living Memory AI आपकी यादों, कहानियों, तस्वीरों और आवाज़ों को सुरक्षित रखने में मदद करता है।",

      getStarted: "शुरू करें →",
      learnMore: "▶ और जानें",

      preserveMoments: "उन पलों को सुरक्षित रखें",
      thatMatter: "जो आपके लिए सबसे खास हैं।",

      aiMemoryChat: "AI मेमोरी चैट",
      askPast: "अपने अतीत के बारे में पूछें।",

      voiceMemoryCard: "वॉइस मेमोरी",
      recordMoments: "खास पलों को रिकॉर्ड करें।",

      photoMemoryCard: "फोटो मेमोरी",
      keepVisual: "यादों को तस्वीरों के रूप में रखें।",

      privateMemories: "निजी यादें",
      secureAlways: "सुरक्षित। निजी। हमेशा आपकी।",

      featuresTitle: "आपकी यादों के लिए सब कुछ",

      textMemories: "टेक्स्ट यादें",
      textMemoriesDesc: "अपने विचार, कहानियां और खास पल लिखें।",

      photoMemories: "फोटो यादें",
      photoMemoriesDesc: "अपनी यादों के साथ तस्वीरें सुरक्षित रखें।",

      voiceMemories: "आवाज़ की यादें",
      voiceMemoriesDesc: "अपनी खास बातें और बातचीत रिकॉर्ड करें।",

      aiChat: "AI चैट",
      aiChatDesc: "AI की मदद से अपनी यादों से बात करें।",

      smartSearch: "स्मार्ट सर्च",
      smartSearchDesc: "कीवर्ड की मदद से अपनी यादें जल्दी खोजें।",

      secure: "सुरक्षित और निजी",
      secureDesc: "आपकी यादें आपके निजी अकाउंट में सुरक्षित रहती हैं।",

      memoriesSaved: "सेव की गई यादें",
      memoryFormats: "यादों के फॉर्मेट",
      memoryAssistant: "मेमोरी असिस्टेंट",
      storyAvailable: "आपकी कहानी उपलब्ध है",

      talkMemories: "अपनी यादों से बात करें",
      aiResponses: "AI उत्तर:",
      askPlaceholder: "अपनी यादों के बारे में कुछ पूछें...",
      askAI: "Living Memory AI से पूछें",
      thinking: "सोच रहा है...",
      askAnything: "अपनी सेव की गई यादों के बारे में कुछ भी पूछें।",

      findMemory: "याद खोजें",
      searchPlaceholder: "अपनी यादें खोजें...",
      noResults: "कोई याद नहीं मिली।",
      searchResultsFor: "परिणाम",

      saveMemory: "नई याद सेव करें",
      titlePlaceholder: "अपनी याद को एक शीर्षक दें...",
      memoryPlaceholder: "अपनी याद यहां लिखें...",
      addPhoto: "📸 फोटो जोड़ें",
      removePhoto: "❌ फोटो हटाएं",
      save: "याद सेव करें 💜",
      saving: "सेव हो रहा है...",

      myMemories: "मेरी यादें",
      refresh: "🔄 रिफ्रेश",
      waiting: "आपकी यादों का संग्रह आपका इंतजार कर रहा है ✨",
      firstMemory: "ऊपर अपनी पहली खास याद सेव करें।",

      edit: "✏️ एडिट",
      delete: "🗑️ डिलीट",
      editMemory: "✏️ याद एडिट करें",
      saveChanges: "💾 बदलाव सेव करें",
      cancel: "रद्द करें",

      titleLabel: "शीर्षक",
      memoryTypeLabel: "याद का प्रकार",
      memoryLabel: "याद",
      voiceMemoryLabel: "वॉइस मेमोरी",

      aboutTitle: "🌟 Living Memory AI के बारे में",
      aboutText:
        "आपकी कहानियों, तस्वीरों और आवाज़ की यादों को AI के माध्यम से सुरक्षित रखने का निजी डिजिटल स्थान।",

      memoryStorage: "मेमोरी स्टोरेज",
      memoryStorageDesc: "महत्वपूर्ण व्यक्तिगत यादें सेव करें।",

      voiceMemory: "वॉइस मेमोरी",
      voiceMemoryDesc: "टाइप करने के बजाय अपनी यादें बोलें।",

      photoMemory: "फोटो यादें",
      photoMemoryDesc: "खास पलों के साथ तस्वीरें जोड़ें।",

      aiConversation: "AI बातचीत",
      aiConversationDesc: "अपनी सेव की गई यादों के बारे में सवाल पूछें।",

      memoriesLive: "यादें हमेशा जीवित रहती हैं।",

      footerCopy: "© 2026 Living Memory AI — आपकी यादें, आपकी कहानी।",

      personal: "व्यक्तिगत",
      college: "कॉलेज",
      family: "परिवार",
      friends: "दोस्त",
      achievement: "उपलब्धि",
      project: "प्रोजेक्ट",
      food: "खाना",
      travel: "यात्रा",
      other: "अन्य",

      email: "ईमेल",
      password: "पासवर्ड",
      username: "यूज़रनेम",

      you: "आप",

      quickQuestions: [
        "मैं अभी किस प्रोजेक्ट पर काम कर रहा/रही हूँ?",
        "मेरी कॉलेज यात्रा के बारे में बताएं।",
        "मैंने कौन-सी महत्वपूर्ण चीजें सेव की हैं?",
      ],

      voiceRecorded: "🎤 आवाज़ रिकॉर्ड हो गई। याद सेव करें।",

      voiceReady: "🎤 वॉइस रिकॉर्डिंग सेव करने के लिए तैयार है।",
    },

    Tamil: {
      mainNavigation: "முக்கிய வழிசெலுத்தல்",
      hideFrom: "இவர்களிடமிருந்து மறைக்கவும்",
      myAccount: "எனது கணக்கு",
      currentAccountFallback: "தற்போதைய கணக்கு",
      home: "முகப்பு",
      features: "அம்சங்கள்",
      memories: "நினைவுகள்",
      about: "எங்களை பற்றி",
      logout: "வெளியேறு",

      welcome: "மீண்டும் வரவேற்கிறோம்",
      startJourney: "உங்கள் நினைவுப் பயணத்தை தொடங்குங்கள்",
      preserveStory: "உங்கள் கதையை பாதுகாக்கவும்",
      welcomeText:
        "உங்கள் மதிப்புமிக்க நினைவுகளை பாதுகாப்பாக சேமித்து எப்போது வேண்டுமானாலும் அவற்றுடன் பேசுங்கள்.",
      createAccount: "கணக்கை உருவாக்கவும்",
      createText:
        "உங்கள் கதைகள், புகைப்படங்கள் மற்றும் குரல் நினைவுகளுக்கான தனிப்பட்ட இடத்தை உருவாக்குங்கள்.",

      login: "உள்நுழைவு →",
      creating: "உருவாக்கப்படுகிறது...",
      loggingIn: "உள்நுழைகிறது...",
      signup: "கணக்கு இல்லையா? பதிவு செய்யுங்கள்",
      alreadyAccount: "ஏற்கனவே கணக்கு உள்ளதா? உள்நுழையுங்கள்",

      aiPowered: "AI நினைவு பாதுகாப்பாளர்",
      heroTitle: "உங்கள் நினைவுகள். உங்கள் பாரம்பரியம்.",
      heroText:
        "Living Memory AI உங்கள் நினைவுகள், கதைகள், புகைப்படங்கள் மற்றும் குரல்களை பாதுகாப்பாக சேமிக்க உதவுகிறது.",

      getStarted: "தொடங்குங்கள் →",
      learnMore: "▶ மேலும் அறிக",

      preserveMoments: "முக்கியமான தருணங்களை பாதுகாக்கவும்",
      thatMatter: "அவை எப்போதும் நினைவில் இருக்கட்டும்.",

      aiMemoryChat: "AI நினைவு அரட்டை",
      askPast: "உங்கள் கடந்த காலத்தைப் பற்றி கேளுங்கள்.",

      voiceMemoryCard: "குரல் நினைவு",
      recordMoments: "முக்கியமான தருணங்களை பதிவு செய்யுங்கள்.",

      photoMemoryCard: "புகைப்பட நினைவு",
      keepVisual: "நினைவுகளை படங்களாக பாதுகாக்கவும்.",

      privateMemories: "தனிப்பட்ட நினைவுகள்",
      secureAlways: "பாதுகாப்பானது. தனிப்பட்டது. எப்போதும் உங்களுடையது.",

      featuresTitle: "உங்கள் நினைவுகளுக்கு தேவையான அனைத்தும்",

      textMemories: "உரை நினைவுகள்",
      textMemoriesDesc:
        "உங்கள் எண்ணங்கள், கதைகள் மற்றும் சிறப்பு தருணங்களை எழுதுங்கள்.",

      photoMemories: "புகைப்பட நினைவுகள்",
      photoMemoriesDesc:
        "உங்கள் நினைவுகளுடன் புகைப்படங்களை பாதுகாப்பாக சேமியுங்கள்.",

      voiceMemories: "குரல் நினைவுகள்",
      voiceMemoriesDesc:
        "உங்கள் முக்கியமான வார்த்தைகள் மற்றும் உரையாடல்களை பதிவு செய்யுங்கள்.",

      aiChat: "AI அரட்டை",
      aiChatDesc: "AI மூலம் உங்கள் நினைவுகளுடன் பேசுங்கள்.",

      smartSearch: "ஸ்மார்ட் தேடல்",
      smartSearchDesc:
        "முக்கிய சொற்களைப் பயன்படுத்தி நினைவுகளை விரைவாகக் கண்டறியுங்கள்.",

      secure: "பாதுகாப்பானது மற்றும் தனிப்பட்டது",
      secureDesc:
        "உங்கள் நினைவுகள் உங்கள் தனிப்பட்ட கணக்கில் பாதுகாப்பாக இருக்கும்.",

      memoriesSaved: "சேமிக்கப்பட்ட நினைவுகள்",
      memoryFormats: "நினைவு வடிவங்கள்",
      memoryAssistant: "நினைவு உதவியாளர்",
      storyAvailable: "உங்கள் கதை கிடைக்கிறது",

      talkMemories: "உங்கள் நினைவுகளுடன் பேசுங்கள்",
      aiResponses: "AI பதில்கள்:",
      askPlaceholder: "உங்கள் நினைவுகளைப் பற்றி ஏதாவது கேளுங்கள்...",
      askAI: "Living Memory AI-யிடம் கேளுங்கள்",
      thinking: "யோசிக்கிறது...",
      askAnything: "சேமித்த நினைவுகளைப் பற்றி ஏதாவது கேளுங்கள்.",

      findMemory: "நினைவைத் தேடுங்கள்",
      searchPlaceholder: "உங்கள் நினைவுகளைத் தேடுங்கள்...",
      noResults: "பொருத்தமான நினைவுகள் எதுவும் கிடைக்கவில்லை.",
      searchResultsFor: "முடிவுகள்",

      saveMemory: "புதிய நினைவை சேமிக்கவும்",
      titlePlaceholder: "உங்கள் நினைவுக்கு தலைப்பு கொடுங்கள்...",
      memoryPlaceholder: "உங்கள் நினைவை இங்கே எழுதுங்கள்...",
      addPhoto: "📸 புகைப்படம் சேர்க்கவும்",
      removePhoto: "❌ புகைப்படத்தை அகற்றவும்",
      save: "நினைவை சேமிக்கவும் 💜",
      saving: "சேமிக்கப்படுகிறது...",

      myMemories: "என் நினைவுகள்",
      refresh: "🔄 புதுப்பிக்கவும்",
      waiting: "உங்கள் நினைவுத் தொகுப்பு காத்திருக்கிறது ✨",
      firstMemory: "மேலே உங்கள் முதல் சிறப்பு நினைவை சேமிக்கவும்.",

      edit: "✏️ திருத்து",
      delete: "🗑️ நீக்கு",
      editMemory: "✏️ நினைவை திருத்து",
      saveChanges: "💾 மாற்றங்களை சேமி",
      cancel: "ரத்து செய்",

      titleLabel: "தலைப்பு",
      memoryTypeLabel: "நினைவு வகை",
      memoryLabel: "நினைவு",
      voiceMemoryLabel: "குரல் நினைவு",

      aboutTitle: "🌟 Living Memory AI பற்றி",
      aboutText:
        "உங்கள் கதைகள், புகைப்படங்கள் மற்றும் குரல் நினைவுகளை AI மூலம் பாதுகாத்து அனுபவிக்கக்கூடிய தனிப்பட்ட டிஜிட்டல் இடம்.",

      memoryStorage: "நினைவு சேமிப்பு",
      memoryStorageDesc: "முக்கியமான தனிப்பட்ட நினைவுகளை சேமிக்கவும்.",

      voiceMemory: "குரல் நினைவு",
      voiceMemoryDesc: "தட்டச்சு செய்வதற்கு பதிலாக உங்கள் நினைவுகளை பேசுங்கள்.",

      photoMemory: "புகைப்பட நினைவுகள்",
      photoMemoryDesc: "முக்கியமான தருணங்களுடன் புகைப்படங்களை இணைக்கவும்.",

      aiConversation: "AI உரையாடல்",
      aiConversationDesc: "சேமித்த நினைவுகளைப் பற்றி கேள்விகள் கேளுங்கள்.",

      memoriesLive: "நினைவுகள் என்றும் வாழும்.",

      footerCopy: "© 2026 Living Memory AI — உங்கள் நினைவுகள், உங்கள் கதை.",

      personal: "தனிப்பட்ட",
      college: "கல்லூரி",
      family: "குடும்பம்",
      friends: "நண்பர்கள்",
      achievement: "சாதனை",
      project: "திட்டம்",
      food: "உணவு",
      travel: "பயணம்",
      other: "மற்றவை",

      email: "மின்னஞ்சல்",
      password: "கடவுச்சொல்",
      username: "பயனர்பெயர்",

      you: "நீங்கள்",

      quickQuestions: [
        "நான் தற்போது எந்த திட்டத்தில் வேலை செய்கிறேன்?",
        "எனது கல்லூரி பயணத்தைப் பற்றி சொல்லுங்கள்.",
        "நான் சேமித்துள்ள முக்கியமான விஷயங்கள் என்ன?",
      ],

      voiceRecorded: "🎤 குரல் பதிவு செய்யப்பட்டது. நினைவை சேமிக்கவும்.",

      voiceReady: "🎤 குரல் பதிவு சேமிக்க தயாராக உள்ளது.",
    },

    Malayalam: {
      mainNavigation: "പ്രധാന നാവിഗേഷൻ",
      hideFrom: "ഇവരിൽ നിന്ന് മറയ്ക്കുക",
      myAccount: "എന്റെ അക്കൗണ്ട്",
      currentAccountFallback: "നിലവിലെ അക്കൗണ്ട്",
      home: "ഹോം",
      features: "സവിശേഷതകൾ",
      memories: "ഓർമ്മകൾ",
      about: "ഞങ്ങളെക്കുറിച്ച്",
      logout: "ലോഗ് ഔട്ട്",

      welcome: "വീണ്ടും സ്വാഗതം",
      startJourney: "നിങ്ങളുടെ ഓർമ്മ യാത്ര ആരംഭിക്കൂ",
      preserveStory: "നിങ്ങളുടെ കഥ സംരക്ഷിക്കൂ",
      welcomeText:
        "നിങ്ങളുടെ വിലപ്പെട്ട ഓർമ്മകൾ സുരക്ഷിതമായി സൂക്ഷിക്കുകയും എപ്പോൾ വേണമെങ്കിലും അവയുമായി സംസാരിക്കുകയും ചെയ്യൂ.",
      createAccount: "അക്കൗണ്ട് സൃഷ്ടിക്കുക",
      createText:
        "നിങ്ങളുടെ കഥകൾ, ഫോട്ടോകൾ, ശബ്ദ ഓർമ്മകൾ എന്നിവയ്ക്കായി ഒരു സ്വകാര്യ ഇടം സൃഷ്ടിക്കൂ.",

      login: "ലോഗിൻ →",
      creating: "സൃഷ്ടിക്കുന്നു...",
      loggingIn: "ലോഗിൻ ചെയ്യുന്നു...",
      signup: "അക്കൗണ്ട് ഇല്ലേ? സൈൻ അപ്പ് ചെയ്യൂ",
      alreadyAccount: "ഇതിനകം അക്കൗണ്ട് ഉണ്ടോ? ലോഗിൻ ചെയ്യൂ",

      aiPowered: "AI മെമ്മറി കീപ്പർ",
      heroTitle: "നിങ്ങളുടെ ഓർമ്മകൾ. നിങ്ങളുടെ പൈതൃകം.",
      heroText:
        "Living Memory AI നിങ്ങളുടെ ഓർമ്മകളും കഥകളും ഫോട്ടോകളും ശബ്ദങ്ങളും സുരക്ഷിതമായി സൂക്ഷിക്കാൻ സഹായിക്കുന്നു.",

      getStarted: "തുടങ്ങാം →",
      learnMore: "▶ കൂടുതൽ അറിയുക",

      preserveMoments: "പ്രധാനപ്പെട്ട നിമിഷങ്ങൾ സംരക്ഷിക്കൂ",
      thatMatter: "അവ എന്നും നിങ്ങളുടെ ഓർമ്മയിൽ നിലനിൽക്കട്ടെ.",

      aiMemoryChat: "AI ഓർമ്മ ചാറ്റ്",
      askPast: "നിങ്ങളുടെ ഭൂതകാലത്തെക്കുറിച്ച് ചോദിക്കൂ.",

      voiceMemoryCard: "വോയ്സ് ഓർമ്മ",
      recordMoments: "വിലപ്പെട്ട നിമിഷങ്ങൾ റെക്കോർഡ് ചെയ്യൂ.",

      photoMemoryCard: "ഫോട്ടോ ഓർമ്മ",
      keepVisual: "ഓർമ്മകൾ ചിത്രങ്ങളായി സൂക്ഷിക്കൂ.",

      privateMemories: "സ്വകാര്യ ഓർമ്മകൾ",
      secureAlways: "സുരക്ഷിതം. സ്വകാര്യം. എപ്പോഴും നിങ്ങളുടേത്.",

      featuresTitle: "നിങ്ങളുടെ ഓർമ്മകൾക്ക് വേണ്ടതെല്ലാം",

      textMemories: "ടെക്സ്റ്റ് ഓർമ്മകൾ",
      textMemoriesDesc:
        "നിങ്ങളുടെ ചിന്തകളും കഥകളും പ്രത്യേക നിമിഷങ്ങളും എഴുതൂ.",

      photoMemories: "ഫോട്ടോ ഓർമ്മകൾ",
      photoMemoriesDesc:
        "നിങ്ങളുടെ ഓർമ്മകളോടൊപ്പം ഫോട്ടോകൾ സുരക്ഷിതമായി സൂക്ഷിക്കൂ.",

      voiceMemories: "വോയ്സ് ഓർമ്മകൾ",
      voiceMemoriesDesc:
        "നിങ്ങളുടെ വിലപ്പെട്ട വാക്കുകളും സംഭാഷണങ്ങളും റെക്കോർഡ് ചെയ്യൂ.",

      aiChat: "AI ചാറ്റ്",
      aiChatDesc: "AI ഉപയോഗിച്ച് നിങ്ങളുടെ ഓർമ്മകളുമായി സംസാരിക്കൂ.",

      smartSearch: "സ്മാർട്ട് തിരയൽ",
      smartSearchDesc:
        "കീവേഡുകൾ ഉപയോഗിച്ച് നിങ്ങളുടെ ഓർമ്മകൾ വേഗത്തിൽ കണ്ടെത്തൂ.",

      secure: "സുരക്ഷിതവും സ്വകാര്യവും",
      secureDesc:
        "നിങ്ങളുടെ ഓർമ്മകൾ നിങ്ങളുടെ സ്വകാര്യ അക്കൗണ്ടിൽ സുരക്ഷിതമായിരിക്കും.",

      memoriesSaved: "സംരക്ഷിച്ച ഓർമ്മകൾ",
      memoryFormats: "ഓർമ്മ ഫോർമാറ്റുകൾ",
      memoryAssistant: "ഓർമ്മ സഹായി",
      storyAvailable: "നിങ്ങളുടെ കഥ ലഭ്യമാണ്",

      talkMemories: "നിങ്ങളുടെ ഓർമ്മകളോട് സംസാരിക്കൂ",
      aiResponses: "AI മറുപടികൾ:",
      askPlaceholder: "നിങ്ങളുടെ ഓർമ്മകളെക്കുറിച്ച് എന്തെങ്കിലും ചോദിക്കൂ...",
      askAI: "Living Memory AI-യോട് ചോദിക്കൂ",
      thinking: "ചിന്തിക്കുന്നു...",
      askAnything: "നിങ്ങൾ സംരക്ഷിച്ച ഓർമ്മകളെക്കുറിച്ച് എന്തും ചോദിക്കൂ.",

      findMemory: "ഒരു ഓർമ്മ കണ്ടെത്തൂ",
      searchPlaceholder: "നിങ്ങളുടെ ഓർമ്മകൾ തിരയൂ...",
      noResults: "പൊരുത്തപ്പെടുന്ന ഓർമ്മകളൊന്നും കണ്ടെത്തിയില്ല.",
      searchResultsFor: "ഫലങ്ങൾ",

      saveMemory: "പുതിയ ഓർമ്മ സംരക്ഷിക്കൂ",
      titlePlaceholder: "നിങ്ങളുടെ ഓർമ്മയ്ക്ക് ഒരു തലക്കെട്ട് നൽകൂ...",
      memoryPlaceholder: "നിങ്ങളുടെ ഓർമ്മ ഇവിടെ എഴുതൂ...",
      addPhoto: "📸 ഫോട്ടോ ചേർക്കൂ",
      removePhoto: "❌ ഫോട്ടോ നീക്കം ചെയ്യൂ",
      save: "ഓർമ്മ സംരക്ഷിക്കൂ 💜",
      saving: "സംരക്ഷിക്കുന്നു...",

      myMemories: "എന്റെ ഓർമ്മകൾ",
      refresh: "🔄 പുതുക്കുക",
      waiting: "നിങ്ങളുടെ ഓർമ്മ ശേഖരം കാത്തിരിക്കുന്നു ✨",
      firstMemory: "മുകളിൽ നിങ്ങളുടെ ആദ്യത്തെ പ്രത്യേക ഓർമ്മ സംരക്ഷിക്കൂ.",

      edit: "✏️ തിരുത്തുക",
      delete: "🗑️ ഇല്ലാതാക്കുക",
      editMemory: "✏️ ഓർമ്മ തിരുത്തുക",
      saveChanges: "💾 മാറ്റങ്ങൾ സംരക്ഷിക്കുക",
      cancel: "റദ്ദാക്കുക",

      titleLabel: "തലക്കെട്ട്",
      memoryTypeLabel: "ഓർമ്മയുടെ തരം",
      memoryLabel: "ഓർമ്മ",
      voiceMemoryLabel: "വോയ്സ് ഓർമ്മ",

      aboutTitle: "🌟 Living Memory AI-യെ കുറിച്ച്",
      aboutText:
        "നിങ്ങളുടെ കഥകളും ഫോട്ടോകളും ശബ്ദ ഓർമ്മകളും AI ഉപയോഗിച്ച് സംരക്ഷിക്കാനും അനുഭവിക്കാനും കഴിയുന്ന വ്യക്തിഗത ഡിജിറ്റൽ ഇടം.",

      memoryStorage: "മെമ്മറി സ്റ്റോറേജ്",
      memoryStorageDesc: "പ്രധാനപ്പെട്ട വ്യക്തിഗത ഓർമ്മകൾ സംരക്ഷിക്കൂ.",

      voiceMemory: "വോയ്സ് മെമ്മറി",
      voiceMemoryDesc:
        "ടൈപ്പ് ചെയ്യുന്നതിന് പകരം നിങ്ങളുടെ ഓർമ്മകൾ സംസാരിക്കൂ.",

      photoMemory: "ഫോട്ടോ ഓർമ്മകൾ",
      photoMemoryDesc: "പ്രധാനപ്പെട്ട നിമിഷങ്ങളിലേക്ക് ഫോട്ടോകൾ ചേർക്കൂ.",

      aiConversation: "AI സംഭാഷണം",
      aiConversationDesc:
        "നിങ്ങൾ സംരക്ഷിച്ച ഓർമ്മകളെക്കുറിച്ച് ചോദ്യങ്ങൾ ചോദിക്കൂ.",

      memoriesLive: "ഓർമ്മകൾ എന്നും ജീവിക്കും.",

      footerCopy: "© 2026 Living Memory AI — നിങ്ങളുടെ ഓർമ്മകൾ, നിങ്ങളുടെ കഥ.",

      personal: "വ്യക്തിഗതം",
      college: "കോളേജ്",
      family: "കുടുംബം",
      friends: "സുഹൃത്തുക്കൾ",
      achievement: "നേട്ടം",
      project: "പ്രോജക്റ്റ്",
      food: "ഭക്ഷണം",
      travel: "യാത്ര",
      other: "മറ്റുള്ളവ",

      email: "ഇമെയിൽ",
      password: "പാസ്‌വേഡ്",
      username: "ഉപയോക്തൃനാമം",

      you: "നിങ്ങൾ",

      quickQuestions: [
        "ഞാൻ ഇപ്പോൾ ഏത് പ്രോജക്റ്റിലാണ് പ്രവർത്തിക്കുന്നത്?",
        "എന്റെ കോളേജ് യാത്രയെക്കുറിച്ച് പറയൂ.",
        "ഞാൻ സംരക്ഷിച്ച പ്രധാനപ്പെട്ട കാര്യങ്ങൾ എന്തൊക്കെയാണ്?",
      ],

      voiceRecorded: "🎤 ശബ്ദം റെക്കോർഡ് ചെയ്തു. ഓർമ്മ സംരക്ഷിക്കൂ.",

      voiceReady: "🎤 വോയ്സ് റെക്കോർഡിംഗ് സംരക്ഷിക്കാൻ തയ്യാറാണ്.",
    },
  };

  const ui = translations[language] || translations.English;

  // Text used by the signed-in workspace pages. Keep this separate from
  // the landing-page translations so every workspace section changes together.
  const workspaceTextTranslations = {
    English: {
      brandTagline: "Your story, preserved",
      workspace: "WORKSPACE",
      breadcrumb: "LIVING MEMORY AI / WORKSPACE",
      closeNavigation: "Close navigation",
      openNavigation: "Open navigation",
      selectLanguage: "Select language",
      sidebarNote:
        "Your memories are part of your story. Keep adding the moments that matter.",
      grandparentsMode: "Grandparents Mode",
      personalMemorySpace: "YOUR PERSONAL MEMORY SPACE",
      welcomeBack: "Welcome back",
      welcomeDescription:
        "Your important moments, people and stories — all in one place.",
      addMemory: "+ Add a memory",
      totalMemories: "Total memories",
      openMemoryLibrary: "Open memory library →",
      customProfiles: "Custom profiles",
      explorePeople: "Explore your people →",
      photoMemories: "Photo memories",
      openPhotoGallery: "Open photo gallery →",
      voiceMemories: "Voice memories",
      listenRecordings: "Listen to recordings →",
      yourCollection: "YOUR COLLECTION",
      recentMemories: "Recent memories",
      viewAll: "View all →",
      storyStarts: "Your story starts here",
      saveFirstMemory:
        "Save your first special memory to see it on your dashboard.",
      createFirstMemory: "Create your first memory",
      jumpBackIn: "JUMP BACK IN",
      quickAccess: "Quick access",
      askYourAI: "Ask your AI",
      talkToSavedMemories: "Talk to your saved memories",
      peopleProfiles: "People profiles",
      exploreMemoriesByPerson: "Explore memories by person",
      memoryTimeline: "Memory timeline",
      revisitByDate: "Revisit moments by date",
      preferences: "PREFERENCES",
      preferencesTitle: "Preferences",
      manageLanguageAccount: "Manage language and account",
      chatWith: "Chat with memories of:",
      allMyMemories: "All my memories",
      selectedProfile: "Selected Profile",
      aiSearchOnlyProfile:
        "🔒 The AI will search only memories linked to this profile.",
      aiSearchAll: "💭 The AI can search across all your saved memories.",
      listen: "🔊 Listen",
      linkedProfile: "Linked Profile:",
      noProfileAssigned: "No profile assigned",
      hideMemoryFrom: "🔒 Hide this memory from",
      privacyDescription:
        "Select family profiles that should not be able to view this memory.",
      createProfileForPrivacy:
        "Create a relationship profile to set memory privacy.",
      whoseMemory: "Whose memory is this?",
      generalMemory: "General memory — no profile",
      showAllMemories: "Show All Memories",
      filterMemories: "Filter memories",
      filterDescription: "Find moments by category or date range.",
      clearAll: "↺ Clear all",
      profile: "Profile",
      allProfiles: "All profiles",
      unassignedMemories: "Unassigned memories",
      category: "Category",
      allCategories: "All categories",
      fromDate: "From date",
      toDate: "To date",
      showing: "Showing",
      memory: "memory",
      memories: "memories",
      noMatchingMemories: "No matching memories",
      changeFilters: "Try changing the category or date filters.",
      linkedProfileFallback: "Linked profile",
      recordedMoments: "YOUR RECORDED MOMENTS",
      voiceMemoriesTitle: "Voice memories",
      listenSavedRecordings:
        "Listen to the voices and recordings you have saved with your memories.",
      recordMemory: "+ Record a memory",
      noVoiceMemories: "No voice memories yet",
      useVoiceRecorder:
        "Use the voice recorder in Add Memory to save your first recording.",
      goToAddMemory: "Go to Add Memory",
      viewMemory: "View memory →",
      visualStory: "YOUR VISUAL STORY",
      photoMemoriesTitle: "Photo memories",
      browsePhotos: "Browse the photographs attached to your saved memories.",
      addPhoto: "+ Add a photo",
      noPhotoMemories: "No photo memories yet",
      addPhotoToGallery:
        "Add a photo when you create a memory to build your gallery.",
      savedMemory: "Saved memory",
      settings: "Settings",
      settingsDescription:
        "Manage your display language and review your account details.",
      displayLanguage: "Display language",
      chooseLanguage: "Choose the language used throughout Living Memory AI.",
      signedInAccount: "Signed-in account",
      currentAccount: "Your current account for this memory space.",
      accountId: "Account ID",
      accountIdDescription: "Used by this app to associate saved memories.",
      backToDashboard: "Back to dashboard",
      imageFormatError: "Please select a JPG, PNG, WEBP or GIF image.",
      recordMemoryButton: "Record Memory",
      transcriptAdded: "Transcript added",
      imageUploadError: "Could not upload image.",
      profileNameRequired: "Please enter a profile name.",
      relationshipRequired: "Please enter the relationship.",
      loginRequired: "Please login first.",
      profileLoadError: "Could not load profiles.",
    },
    Kannada: {
      brandTagline: "ನಿಮ್ಮ ಕಥೆ, ಸದಾ ನೆನಪಿನಲ್ಲಿ",
      workspace: "ಕಾರ್ಯಸ್ಥಳ",
      breadcrumb: "ಲಿವಿಂಗ್ ಮೆಮೊರಿ AI / ಕಾರ್ಯಸ್ಥಳ",
      closeNavigation: "ನ್ಯಾವಿಗೇಶನ್ ಮುಚ್ಚಿ",
      openNavigation: "ನ್ಯಾವಿಗೇಶನ್ ತೆರೆಯಿರಿ",
      selectLanguage: "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
      sidebarNote:
        "ನಿಮ್ಮ ನೆನಪುಗಳು ನಿಮ್ಮ ಕಥೆಯ ಭಾಗ. ಮುಖ್ಯವಾದ ಕ್ಷಣಗಳನ್ನು ಸೇರಿಸುತ್ತಿರಿ.",
      grandparentsMode: "ಅಜ್ಜ-ಅಜ್ಜಿ ಮೋಡ್",
      personalMemorySpace: "ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ನೆನಪುಗಳ ಸ್ಥಳ",
      welcomeBack: "ಮತ್ತೆ ಸ್ವಾಗತ",
      welcomeDescription:
        "ನಿಮ್ಮ ಪ್ರಮುಖ ಕ್ಷಣಗಳು, ಜನರು ಮತ್ತು ಕಥೆಗಳು — ಎಲ್ಲವೂ ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ.",
      addMemory: "+ ನೆನಪು ಸೇರಿಸಿ",
      totalMemories: "ಒಟ್ಟು ನೆನಪುಗಳು",
      openMemoryLibrary: "ನೆನಪುಗಳ ಸಂಗ್ರಹ ತೆರೆಯಿರಿ →",
      customProfiles: "ವೈಯಕ್ತಿಕ ಪ್ರೊಫೈಲ್‌ಗಳು",
      explorePeople: "ನಿಮ್ಮ ಜನರನ್ನು ನೋಡಿ →",
      photoMemories: "ಫೋಟೋ ನೆನಪುಗಳು",
      openPhotoGallery: "ಫೋಟೋ ಗ್ಯಾಲರಿ ತೆರೆಯಿರಿ →",
      voiceMemories: "ಧ್ವನಿ ನೆನಪುಗಳು",
      listenRecordings: "ಧ್ವನಿ ದಾಖಲೆಗಳನ್ನು ಕೇಳಿ →",
      yourCollection: "ನಿಮ್ಮ ಸಂಗ್ರಹ",
      recentMemories: "ಇತ್ತೀಚಿನ ನೆನಪುಗಳು",
      viewAll: "ಎಲ್ಲವನ್ನೂ ನೋಡಿ →",
      storyStarts: "ನಿಮ್ಮ ಕಥೆ ಇಲ್ಲಿ ಆರಂಭವಾಗುತ್ತದೆ",
      saveFirstMemory:
        "ನಿಮ್ಮ ಮೊದಲ ವಿಶೇಷ ನೆನಪನ್ನು ಉಳಿಸಿ; ಅದು ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಕಾಣುತ್ತದೆ.",
      createFirstMemory: "ನಿಮ್ಮ ಮೊದಲ ನೆನಪನ್ನು ರಚಿಸಿ",
      jumpBackIn: "ಮತ್ತೆ ಮುಂದುವರಿಯಿರಿ",
      quickAccess: "ತ್ವರಿತ ಪ್ರವೇಶ",
      askYourAI: "ನಿಮ್ಮ AI ಅನ್ನು ಕೇಳಿ",
      talkToSavedMemories: "ಉಳಿಸಿದ ನೆನಪುಗಳೊಂದಿಗೆ ಮಾತನಾಡಿ",
      peopleProfiles: "ಜನರ ಪ್ರೊಫೈಲ್‌ಗಳು",
      exploreMemoriesByPerson: "ವ್ಯಕ್ತಿಯ ಪ್ರಕಾರ ನೆನಪುಗಳನ್ನು ನೋಡಿ",
      memoryTimeline: "ನೆನಪುಗಳ ಕಾಲರೇಖೆ",
      revisitByDate: "ದಿನಾಂಕದ ಪ್ರಕಾರ ಕ್ಷಣಗಳನ್ನು ಮತ್ತೆ ನೋಡಿ",
      preferences: "ಆದ್ಯತೆಗಳು",
      preferencesTitle: "ಆದ್ಯತೆಗಳು",
      manageLanguageAccount: "ಭಾಷೆ ಮತ್ತು ಖಾತೆಯನ್ನು ನಿರ್ವಹಿಸಿ",
      chatWith: "ಯಾರ ನೆನಪುಗಳೊಂದಿಗೆ ಮಾತನಾಡಬೇಕು:",
      allMyMemories: "ನನ್ನ ಎಲ್ಲಾ ನೆನಪುಗಳು",
      selectedProfile: "ಆಯ್ಕೆ ಮಾಡಿದ ಪ್ರೊಫೈಲ್",
      aiSearchOnlyProfile:
        "🔒 AI ಈ ಪ್ರೊಫೈಲ್‌ಗೆ ಸಂಬಂಧಿಸಿದ ನೆನಪುಗಳನ್ನು ಮಾತ್ರ ಹುಡುಕುತ್ತದೆ.",
      aiSearchAll: "💭 AI ನೀವು ಉಳಿಸಿದ ಎಲ್ಲಾ ನೆನಪುಗಳಲ್ಲಿ ಹುಡುಕಬಹುದು.",
      listen: "🔊 ಕೇಳಿ",
      linkedProfile: "ಸಂಬಂಧಿತ ಪ್ರೊಫೈಲ್:",
      noProfileAssigned: "ಯಾವುದೇ ಪ್ರೊಫೈಲ್ ಆಯ್ಕೆಮಾಡಿಲ್ಲ",
      hideMemoryFrom: "🔒 ಈ ನೆನಪನ್ನು ಇವರಿಂದ ಮರೆಮಾಡಿ",
      privacyDescription:
        "ಈ ನೆನಪನ್ನು ನೋಡಬಾರದ ಕುಟುಂಬದ ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      createProfileForPrivacy: "ನೆನಪಿನ ಗೌಪ್ಯತೆ ಹೊಂದಿಸಲು ಸಂಬಂಧದ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ.",
      whoseMemory: "ಇದು ಯಾರ ನೆನಪು?",
      generalMemory: "ಸಾಮಾನ್ಯ ನೆನಪು — ಪ್ರೊಫೈಲ್ ಇಲ್ಲ",
      showAllMemories: "ಎಲ್ಲಾ ನೆನಪುಗಳನ್ನು ತೋರಿಸಿ",
      filterMemories: "ನೆನಪುಗಳನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ",
      filterDescription: "ವರ್ಗ ಅಥವಾ ದಿನಾಂಕದ ಅವಧಿಯ ಮೂಲಕ ಕ್ಷಣಗಳನ್ನು ಹುಡುಕಿ.",
      clearAll: "↺ ಎಲ್ಲವನ್ನೂ ತೆರವುಗೊಳಿಸಿ",
      profile: "ಪ್ರೊಫೈಲ್",
      allProfiles: "ಎಲ್ಲಾ ಪ್ರೊಫೈಲ್‌ಗಳು",
      unassignedMemories: "ನಿಗದಿಪಡಿಸದ ನೆನಪುಗಳು",
      category: "ವರ್ಗ",
      allCategories: "ಎಲ್ಲಾ ವರ್ಗಗಳು",
      fromDate: "ಆರಂಭ ದಿನಾಂಕ",
      toDate: "ಅಂತಿಮ ದಿನಾಂಕ",
      showing: "ತೋರಿಸಲಾಗುತ್ತಿದೆ",
      memory: "ನೆನಪು",
      memories: "ನೆನಪುಗಳು",
      noMatchingMemories: "ಹೊಂದಾಣಿಕೆಯ ನೆನಪುಗಳಿಲ್ಲ",
      changeFilters: "ವರ್ಗ ಅಥವಾ ದಿನಾಂಕದ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಬದಲಾಯಿಸಿ ನೋಡಿ.",
      linkedProfileFallback: "ಸಂಬಂಧಿತ ಪ್ರೊಫೈಲ್",
      recordedMoments: "ನೀವು ದಾಖಲಿಸಿದ ಕ್ಷಣಗಳು",
      voiceMemoriesTitle: "ಧ್ವನಿ ನೆನಪುಗಳು",
      listenSavedRecordings:
        "ನಿಮ್ಮ ನೆನಪುಗಳೊಂದಿಗೆ ಉಳಿಸಿದ ಧ್ವನಿಗಳು ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ಕೇಳಿ.",
      recordMemory: "+ ನೆನಪನ್ನು ದಾಖಲಿಸಿ",
      noVoiceMemories: "ಇನ್ನೂ ಧ್ವನಿ ನೆನಪುಗಳಿಲ್ಲ",
      useVoiceRecorder:
        "ಮೊದಲ ಧ್ವನಿ ದಾಖಲೆಯನ್ನು ಉಳಿಸಲು ನೆನಪು ಸೇರಿಸುವ ವಿಭಾಗದ ರೆಕಾರ್ಡರ್ ಬಳಸಿ.",
      goToAddMemory: "ನೆನಪು ಸೇರಿಸಲು ಹೋಗಿ",
      viewMemory: "ನೆನಪನ್ನು ನೋಡಿ →",
      visualStory: "ನಿಮ್ಮ ಚಿತ್ರಗಳ ಕಥೆ",
      photoMemoriesTitle: "ಫೋಟೋ ನೆನಪುಗಳು",
      browsePhotos: "ನೀವು ಉಳಿಸಿದ ನೆನಪುಗಳಿಗೆ ಸೇರಿಸಿದ ಫೋಟೋಗಳನ್ನು ನೋಡಿ.",
      addPhoto: "+ ಫೋಟೋ ಸೇರಿಸಿ",
      noPhotoMemories: "ಇನ್ನೂ ಫೋಟೋ ನೆನಪುಗಳಿಲ್ಲ",
      addPhotoToGallery: "ಗ್ಯಾಲರಿ ನಿರ್ಮಿಸಲು ನೆನಪು ರಚಿಸುವಾಗ ಫೋಟೋ ಸೇರಿಸಿ.",
      savedMemory: "ಉಳಿಸಿದ ನೆನಪು",
      settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
      settingsDescription:
        "ಪ್ರದರ್ಶನ ಭಾಷೆಯನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಖಾತೆ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
      displayLanguage: "ಪ್ರದರ್ಶನ ಭಾಷೆ",
      chooseLanguage: "ಲಿವಿಂಗ್ ಮೆಮೊರಿ AI ಯಲ್ಲಿ ಬಳಸುವ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      signedInAccount: "ಲಾಗಿನ್ ಮಾಡಿದ ಖಾತೆ",
      currentAccount: "ಈ ನೆನಪುಗಳ ಸ್ಥಳಕ್ಕೆ ಬಳಸುತ್ತಿರುವ ನಿಮ್ಮ ಖಾತೆ.",
      accountId: "ಖಾತೆ ID",
      accountIdDescription:
        "ಉಳಿಸಿದ ನೆನಪುಗಳನ್ನು ನಿಮ್ಮ ಖಾತೆಗೆ ಸಂಪರ್ಕಿಸಲು ಬಳಸಲಾಗುತ್ತದೆ.",
      backToDashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ",
      imageFormatError: "JPG, PNG, WEBP ಅಥವಾ GIF ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      recordMemoryButton: "ನೆನಪನ್ನು ದಾಖಲಿಸಿ",
      transcriptAdded: "ಪಠ್ಯ ಸೇರಿಸಲಾಗಿದೆ",
      imageUploadError: "ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
      profileNameRequired: "ಪ್ರೊಫೈಲ್ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
      relationshipRequired: "ಸಂಬಂಧವನ್ನು ನಮೂದಿಸಿ.",
      loginRequired: "ಮೊದಲು ಲಾಗಿನ್ ಮಾಡಿ.",
      profileLoadError: "ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.",
    },
    Hindi: {
      brandTagline: "आपकी कहानी, सहेजी हुई",
      workspace: "कार्यस्थान",
      breadcrumb: "लिविंग मेमोरी AI / कार्यस्थान",
      closeNavigation: "नेविगेशन बंद करें",
      openNavigation: "नेविगेशन खोलें",
      selectLanguage: "भाषा चुनें",
      sidebarNote:
        "आपकी यादें आपकी कहानी का हिस्सा हैं। खास पलों को जोड़ते रहें।",
      grandparentsMode: "दादा-दादी मोड",
      personalMemorySpace: "आपकी निजी यादों की जगह",
      welcomeBack: "वापसी पर स्वागत है",
      welcomeDescription: "आपके खास पल, लोग और कहानियां — सब एक ही जगह।",
      addMemory: "+ याद जोड़ें",
      totalMemories: "कुल यादें",
      openMemoryLibrary: "यादों की लाइब्रेरी खोलें →",
      customProfiles: "कस्टम प्रोफ़ाइल",
      explorePeople: "अपने लोगों को देखें →",
      photoMemories: "फोटो यादें",
      openPhotoGallery: "फोटो गैलरी खोलें →",
      voiceMemories: "वॉइस यादें",
      listenRecordings: "रिकॉर्डिंग सुनें →",
      yourCollection: "आपका संग्रह",
      recentMemories: "हाल की यादें",
      viewAll: "सभी देखें →",
      storyStarts: "आपकी कहानी यहां शुरू होती है",
      saveFirstMemory: "अपनी पहली खास याद सेव करें, वह डैशबोर्ड पर दिखाई देगी।",
      createFirstMemory: "अपनी पहली याद बनाएं",
      jumpBackIn: "फिर से शुरू करें",
      quickAccess: "त्वरित पहुंच",
      askYourAI: "अपने AI से पूछें",
      talkToSavedMemories: "अपनी सेव की गई यादों से बात करें",
      peopleProfiles: "लोगों की प्रोफ़ाइल",
      exploreMemoriesByPerson: "व्यक्ति के अनुसार यादें देखें",
      memoryTimeline: "यादों की समयरेखा",
      revisitByDate: "तारीख के अनुसार पल फिर देखें",
      preferences: "प्राथमिकताएं",
      preferencesTitle: "प्राथमिकताएं",
      manageLanguageAccount: "भाषा और खाता प्रबंधित करें",
      chatWith: "किसकी यादों से बात करें:",
      allMyMemories: "मेरी सभी यादें",
      selectedProfile: "चुनी गई प्रोफ़ाइल",
      aiSearchOnlyProfile: "🔒 AI केवल इस प्रोफ़ाइल से जुड़ी यादें खोजेगा।",
      aiSearchAll: "💭 AI आपकी सभी सेव की गई यादों में खोज सकता है।",
      listen: "🔊 सुनें",
      linkedProfile: "जुड़ी हुई प्रोफ़ाइल:",
      noProfileAssigned: "कोई प्रोफ़ाइल नहीं चुनी गई",
      hideMemoryFrom: "🔒 यह याद इनसे छिपाएं",
      privacyDescription:
        "उन परिवार प्रोफ़ाइलों को चुनें जिन्हें यह याद नहीं दिखनी चाहिए।",
      createProfileForPrivacy:
        "याद की गोपनीयता तय करने के लिए संबंध प्रोफ़ाइल बनाएं।",
      whoseMemory: "यह किसकी याद है?",
      generalMemory: "सामान्य याद — कोई प्रोफ़ाइल नहीं",
      showAllMemories: "सभी यादें दिखाएं",
      filterMemories: "यादें फ़िल्टर करें",
      filterDescription: "श्रेणी या तारीख के अनुसार पल खोजें।",
      clearAll: "↺ सब साफ़ करें",
      profile: "प्रोफ़ाइल",
      allProfiles: "सभी प्रोफ़ाइलें",
      unassignedMemories: "बिना प्रोफ़ाइल की यादें",
      category: "श्रेणी",
      allCategories: "सभी श्रेणियां",
      fromDate: "शुरू तारीख",
      toDate: "अंतिम तारीख",
      showing: "दिखाई जा रही हैं",
      memory: "याद",
      memories: "यादें",
      noMatchingMemories: "कोई मिलती-जुलती याद नहीं मिली",
      changeFilters: "श्रेणी या तारीख फ़िल्टर बदलकर देखें।",
      linkedProfileFallback: "जुड़ी हुई प्रोफ़ाइल",
      recordedMoments: "आपके रिकॉर्ड किए पल",
      voiceMemoriesTitle: "वॉइस यादें",
      listenSavedRecordings:
        "अपनी यादों के साथ सेव की गई आवाज़ें और रिकॉर्डिंग सुनें।",
      recordMemory: "+ याद रिकॉर्ड करें",
      noVoiceMemories: "अभी कोई वॉइस याद नहीं है",
      useVoiceRecorder:
        "पहली रिकॉर्डिंग सेव करने के लिए Add Memory में वॉइस रिकॉर्डर का उपयोग करें।",
      goToAddMemory: "याद जोड़ने जाएं",
      viewMemory: "याद देखें →",
      visualStory: "आपकी तस्वीरों की कहानी",
      photoMemoriesTitle: "फोटो यादें",
      browsePhotos: "अपनी सेव की गई यादों से जुड़ी तस्वीरें देखें।",
      addPhoto: "+ फोटो जोड़ें",
      noPhotoMemories: "अभी कोई फोटो याद नहीं है",
      addPhotoToGallery: "अपनी गैलरी बनाने के लिए याद बनाते समय फोटो जोड़ें।",
      savedMemory: "सेव की गई याद",
      settings: "सेटिंग्स",
      settingsDescription:
        "डिस्प्ले भाषा प्रबंधित करें और खाते का विवरण देखें।",
      displayLanguage: "डिस्प्ले भाषा",
      chooseLanguage: "Living Memory AI में उपयोग की जाने वाली भाषा चुनें।",
      signedInAccount: "साइन-इन खाता",
      currentAccount: "इस मेमोरी स्पेस के लिए आपका वर्तमान खाता।",
      accountId: "खाता ID",
      accountIdDescription:
        "सेव की गई यादों को खाते से जोड़ने के लिए उपयोग किया जाता है।",
      backToDashboard: "डैशबोर्ड पर वापस जाएं",
      imageFormatError: "कृपया JPG, PNG, WEBP या GIF छवि चुनें।",
      recordMemoryButton: "याद रिकॉर्ड करें",
      transcriptAdded: "ट्रांसक्रिप्ट जोड़ा गया",
      imageUploadError: "छवि अपलोड नहीं हो सकी।",
      profileNameRequired: "कृपया प्रोफ़ाइल का नाम लिखें।",
      relationshipRequired: "कृपया रिश्ता लिखें।",
      loginRequired: "कृपया पहले लॉगिन करें।",
      profileLoadError: "प्रोफ़ाइल लोड नहीं हो सकीं।",
    },
    Tamil: {
      brandTagline: "உங்கள் கதை, பாதுகாக்கப்பட்டது",
      workspace: "பணியிடம்",
      breadcrumb: "லிவிங் மெமரி AI / பணியிடம்",
      closeNavigation: "வழிசெலுத்தலை மூடவும்",
      openNavigation: "வழிசெலுத்தலைத் திறக்கவும்",
      selectLanguage: "மொழியைத் தேர்ந்தெடுக்கவும்",
      sidebarNote:
        "உங்கள் நினைவுகள் உங்கள் கதையின் ஒரு பகுதி. முக்கியமான தருணங்களைத் தொடர்ந்து சேர்க்கவும்.",
      grandparentsMode: "தாத்தா பாட்டி பயன்முறை",
      personalMemorySpace: "உங்கள் தனிப்பட்ட நினைவிடம்",
      welcomeBack: "மீண்டும் வரவேற்கிறோம்",
      welcomeDescription:
        "உங்கள் முக்கியமான தருணங்கள், மனிதர்கள், கதைகள் — அனைத்தும் ஒரே இடத்தில்.",
      addMemory: "+ நினைவைச் சேர்க்கவும்",
      totalMemories: "மொத்த நினைவுகள்",
      openMemoryLibrary: "நினைவு நூலகத்தைத் திறக்கவும் →",
      customProfiles: "தனிப்பயன் சுயவிவரங்கள்",
      explorePeople: "உங்கள் மக்களைப் பார்க்கவும் →",
      photoMemories: "புகைப்பட நினைவுகள்",
      openPhotoGallery: "புகைப்படத் தொகுப்பைத் திறக்கவும் →",
      voiceMemories: "குரல் நினைவுகள்",
      listenRecordings: "பதிவுகளைக் கேளுங்கள் →",
      yourCollection: "உங்கள் தொகுப்பு",
      recentMemories: "சமீபத்திய நினைவுகள்",
      viewAll: "அனைத்தையும் காண்க →",
      storyStarts: "உங்கள் கதை இங்கே தொடங்குகிறது",
      saveFirstMemory:
        "உங்கள் முதல் சிறப்பு நினைவைச் சேமிக்கவும்; அது டாஷ்போர்டில் தெரியும்.",
      createFirstMemory: "உங்கள் முதல் நினைவை உருவாக்கவும்",
      jumpBackIn: "மீண்டும் தொடருங்கள்",
      quickAccess: "விரைவு அணுகல்",
      askYourAI: "உங்கள் AI-யிடம் கேளுங்கள்",
      talkToSavedMemories: "சேமித்த நினைவுகளுடன் பேசுங்கள்",
      peopleProfiles: "நபர் சுயவிவரங்கள்",
      exploreMemoriesByPerson: "நபரின்படி நினைவுகளைப் பாருங்கள்",
      memoryTimeline: "நினைவு காலவரிசை",
      revisitByDate: "தேதியின்படி தருணங்களை மீண்டும் பாருங்கள்",
      preferences: "விருப்பங்கள்",
      preferencesTitle: "விருப்பங்கள்",
      manageLanguageAccount: "மொழி மற்றும் கணக்கை நிர்வகிக்கவும்",
      chatWith: "யாருடைய நினைவுகளுடன் பேச வேண்டும்:",
      allMyMemories: "எனது அனைத்து நினைவுகளும்",
      selectedProfile: "தேர்ந்தெடுத்த சுயவிவரம்",
      aiSearchOnlyProfile:
        "🔒 AI இந்தச் சுயவிவரத்துடன் இணைக்கப்பட்ட நினைவுகளை மட்டுமே தேடும்.",
      aiSearchAll: "💭 AI நீங்கள் சேமித்த அனைத்து நினைவுகளிலும் தேடலாம்.",
      listen: "🔊 கேளுங்கள்",
      linkedProfile: "இணைக்கப்பட்ட சுயவிவரம்:",
      noProfileAssigned: "சுயவிவரம் ஒதுக்கப்படவில்லை",
      hideMemoryFrom: "🔒 இந்த நினைவை இவர்களிடமிருந்து மறைக்கவும்",
      privacyDescription:
        "இந்த நினைவைக் காணக்கூடாத குடும்பச் சுயவிவரங்களைத் தேர்ந்தெடுக்கவும்.",
      createProfileForPrivacy:
        "நினைவு தனியுரிமையை அமைக்க உறவு சுயவிவரத்தை உருவாக்கவும்.",
      whoseMemory: "இது யாருடைய நினைவு?",
      generalMemory: "பொதுவான நினைவு — சுயவிவரம் இல்லை",
      showAllMemories: "அனைத்து நினைவுகளையும் காட்டு",
      filterMemories: "நினைவுகளை வடிகட்டவும்",
      filterDescription: "வகை அல்லது தேதி வரம்பின்படி தருணங்களைக் கண்டறியவும்.",
      clearAll: "↺ அனைத்தையும் அழிக்கவும்",
      profile: "சுயவிவரம்",
      allProfiles: "அனைத்து சுயவிவரங்களும்",
      unassignedMemories: "ஒதுக்கப்படாத நினைவுகள்",
      category: "வகை",
      allCategories: "அனைத்து வகைகளும்",
      fromDate: "தொடக்க தேதி",
      toDate: "முடிவு தேதி",
      showing: "காட்டப்படுவது",
      memory: "நினைவு",
      memories: "நினைவுகள்",
      noMatchingMemories: "பொருந்தும் நினைவுகள் இல்லை",
      changeFilters: "வகை அல்லது தேதி வடிகட்டிகளை மாற்றிப் பாருங்கள்.",
      linkedProfileFallback: "இணைக்கப்பட்ட சுயவிவரம்",
      recordedMoments: "நீங்கள் பதிவு செய்த தருணங்கள்",
      voiceMemoriesTitle: "குரல் நினைவுகள்",
      listenSavedRecordings:
        "உங்கள் நினைவுகளுடன் சேமித்த குரல்கள் மற்றும் பதிவுகளைக் கேளுங்கள்.",
      recordMemory: "+ நினைவைப் பதிவு செய்யவும்",
      noVoiceMemories: "இன்னும் குரல் நினைவுகள் இல்லை",
      useVoiceRecorder:
        "முதல் பதிவைச் சேமிக்க Add Memory-இல் உள்ள குரல் பதிவியைப் பயன்படுத்தவும்.",
      goToAddMemory: "நினைவைச் சேர்க்கச் செல்லவும்",
      viewMemory: "நினைவைக் காண்க →",
      visualStory: "உங்கள் படங்களின் கதை",
      photoMemoriesTitle: "புகைப்பட நினைவுகள்",
      browsePhotos:
        "சேமித்த நினைவுகளுடன் இணைக்கப்பட்ட புகைப்படங்களைப் பாருங்கள்.",
      addPhoto: "+ புகைப்படம் சேர்க்கவும்",
      noPhotoMemories: "இன்னும் புகைப்பட நினைவுகள் இல்லை",
      addPhotoToGallery:
        "உங்கள் தொகுப்பை உருவாக்க நினைவைச் சேமிக்கும் போது புகைப்படத்தைச் சேர்க்கவும்.",
      savedMemory: "சேமித்த நினைவு",
      settings: "அமைப்புகள்",
      settingsDescription:
        "காட்சி மொழியை நிர்வகித்து கணக்கு விவரங்களைப் பாருங்கள்.",
      displayLanguage: "காட்சி மொழி",
      chooseLanguage:
        "Living Memory AI முழுவதும் பயன்படுத்தப்படும் மொழியைத் தேர்ந்தெடுக்கவும்.",
      signedInAccount: "உள்நுழைந்த கணக்கு",
      currentAccount: "இந்த நினைவிடத்திற்கான உங்கள் தற்போதைய கணக்கு.",
      accountId: "கணக்கு ID",
      accountIdDescription:
        "சேமித்த நினைவுகளை கணக்குடன் இணைக்க இந்த பயன்பாடு பயன்படுத்துகிறது.",
      backToDashboard: "டாஷ்போர்டுக்குத் திரும்பவும்",
      imageFormatError: "JPG, PNG, WEBP அல்லது GIF படத்தைத் தேர்ந்தெடுக்கவும்.",
      recordMemoryButton: "நினைவைப் பதிவு செய்யவும்",
      transcriptAdded: "உரை சேர்க்கப்பட்டது",
      imageUploadError: "படத்தைப் பதிவேற்ற முடியவில்லை.",
      profileNameRequired: "சுயவிவரப் பெயரை உள்ளிடவும்.",
      relationshipRequired: "உறவை உள்ளிடவும்.",
      loginRequired: "முதலில் உள்நுழையவும்.",
      profileLoadError: "சுயவிவரங்களை ஏற்ற முடியவில்லை.",
    },
    Malayalam: {
      brandTagline: "നിങ്ങളുടെ കഥ, സൂക്ഷിച്ചിരിക്കുന്നു",
      workspace: "പ്രവർത്തനമേഖല",
      breadcrumb: "ലിവിംഗ് മെമ്മറി AI / പ്രവർത്തനമേഖല",
      closeNavigation: "നാവിഗേഷൻ അടയ്ക്കുക",
      openNavigation: "നാവിഗേഷൻ തുറക്കുക",
      selectLanguage: "ഭാഷ തിരഞ്ഞെടുക്കുക",
      sidebarNote:
        "നിങ്ങളുടെ ഓർമ്മകൾ നിങ്ങളുടെ കഥയുടെ ഭാഗമാണ്. പ്രധാനപ്പെട്ട നിമിഷങ്ങൾ ചേർത്തുകൊണ്ടിരിക്കുക.",
      grandparentsMode: "മുത്തശ്ശൻ മുത്തശ്ശി മോഡ്",
      personalMemorySpace: "നിങ്ങളുടെ വ്യക്തിഗത ഓർമ്മസ്ഥലം",
      welcomeBack: "തിരികെ സ്വാഗതം",
      welcomeDescription:
        "നിങ്ങളുടെ പ്രധാനപ്പെട്ട നിമിഷങ്ങളും ആളുകളും കഥകളും — എല്ലാം ഒരിടത്ത്.",
      addMemory: "+ ഒരു ഓർമ്മ ചേർക്കുക",
      totalMemories: "ആകെ ഓർമ്മകൾ",
      openMemoryLibrary: "ഓർമ്മ ലൈബ്രറി തുറക്കുക →",
      customProfiles: "ഇഷ്ടാനുസൃത പ്രൊഫൈലുകൾ",
      explorePeople: "നിങ്ങളുടെ ആളുകളെ കാണുക →",
      photoMemories: "ഫോട്ടോ ഓർമ്മകൾ",
      openPhotoGallery: "ഫോട്ടോ ഗാലറി തുറക്കുക →",
      voiceMemories: "ശബ്ദ ഓർമ്മകൾ",
      listenRecordings: "റെക്കോർഡിംഗുകൾ കേൾക്കുക →",
      yourCollection: "നിങ്ങളുടെ ശേഖരം",
      recentMemories: "സമീപകാല ഓർമ്മകൾ",
      viewAll: "എല്ലാം കാണുക →",
      storyStarts: "നിങ്ങളുടെ കഥ ഇവിടെ തുടങ്ങുന്നു",
      saveFirstMemory:
        "നിങ്ങളുടെ ആദ്യത്തെ പ്രത്യേക ഓർമ്മ സംരക്ഷിക്കൂ; അത് ഡാഷ്ബോർഡിൽ കാണാം.",
      createFirstMemory: "നിങ്ങളുടെ ആദ്യ ഓർമ്മ സൃഷ്ടിക്കുക",
      jumpBackIn: "വീണ്ടും തുടരുക",
      quickAccess: "വേഗത്തിലുള്ള പ്രവേശനം",
      askYourAI: "നിങ്ങളുടെ AI-യോട് ചോദിക്കുക",
      talkToSavedMemories: "സംരക്ഷിച്ച ഓർമ്മകളോട് സംസാരിക്കുക",
      peopleProfiles: "ആളുകളുടെ പ്രൊഫൈലുകൾ",
      exploreMemoriesByPerson: "വ്യക്തി അനുസരിച്ച് ഓർമ്മകൾ കാണുക",
      memoryTimeline: "ഓർമ്മകളുടെ സമയരേഖ",
      revisitByDate: "തീയതി അനുസരിച്ച് നിമിഷങ്ങൾ വീണ്ടും കാണുക",
      preferences: "മുൻഗണനകൾ",
      preferencesTitle: "മുൻഗണനകൾ",
      manageLanguageAccount: "ഭാഷയും അക്കൗണ്ടും നിയന്ത്രിക്കുക",
      chatWith: "ആരുടെ ഓർമ്മകളോടാണ് സംസാരിക്കേണ്ടത്:",
      allMyMemories: "എന്റെ എല്ലാ ഓർമ്മകളും",
      selectedProfile: "തിരഞ്ഞെടുത്ത പ്രൊഫൈൽ",
      aiSearchOnlyProfile:
        "🔒 AI ഈ പ്രൊഫൈലുമായി ബന്ധിപ്പിച്ച ഓർമ്മകൾ മാത്രം തിരയും.",
      aiSearchAll: "💭 നിങ്ങൾ സംരക്ഷിച്ച എല്ലാ ഓർമ്മകളിലും AI-ക്ക് തിരയാം.",
      listen: "🔊 കേൾക്കുക",
      linkedProfile: "ബന്ധിപ്പിച്ച പ്രൊഫൈൽ:",
      noProfileAssigned: "പ്രൊഫൈൽ നൽകിയിട്ടില്ല",
      hideMemoryFrom: "🔒 ഈ ഓർമ്മ ഇവരിൽ നിന്ന് മറയ്ക്കുക",
      privacyDescription:
        "ഈ ഓർമ്മ കാണാൻ പാടില്ലാത്ത കുടുംബ പ്രൊഫൈലുകൾ തിരഞ്ഞെടുക്കുക.",
      createProfileForPrivacy:
        "ഓർമ്മയുടെ സ്വകാര്യത ക്രമീകരിക്കാൻ ബന്ധ പ്രൊഫൈൽ സൃഷ്ടിക്കുക.",
      whoseMemory: "ഇത് ആരുടെ ഓർമ്മയാണ്?",
      generalMemory: "പൊതുവായ ഓർമ്മ — പ്രൊഫൈൽ ഇല്ല",
      showAllMemories: "എല്ലാ ഓർമ്മകളും കാണിക്കുക",
      filterMemories: "ഓർമ്മകൾ ഫിൽട്ടർ ചെയ്യുക",
      filterDescription:
        "വിഭാഗം അല്ലെങ്കിൽ തീയതി പരിധി അനുസരിച്ച് നിമിഷങ്ങൾ കണ്ടെത്തുക.",
      clearAll: "↺ എല്ലാം മായ്ക്കുക",
      profile: "പ്രൊഫൈൽ",
      allProfiles: "എല്ലാ പ്രൊഫൈലുകളും",
      unassignedMemories: "നിയോഗിക്കാത്ത ഓർമ്മകൾ",
      category: "വിഭാഗം",
      allCategories: "എല്ലാ വിഭാഗങ്ങളും",
      fromDate: "തുടക്ക തീയതി",
      toDate: "അവസാന തീയതി",
      showing: "കാണിക്കുന്നത്",
      memory: "ഓർമ്മ",
      memories: "ഓർമ്മകൾ",
      noMatchingMemories: "പൊരുത്തപ്പെടുന്ന ഓർമ്മകളില്ല",
      changeFilters: "വിഭാഗം അല്ലെങ്കിൽ തീയതി ഫിൽട്ടറുകൾ മാറ്റി നോക്കൂ.",
      linkedProfileFallback: "ബന്ധിപ്പിച്ച പ്രൊഫൈൽ",
      recordedMoments: "നിങ്ങൾ റെക്കോർഡ് ചെയ്ത നിമിഷങ്ങൾ",
      voiceMemoriesTitle: "ശബ്ദ ഓർമ്മകൾ",
      listenSavedRecordings:
        "നിങ്ങളുടെ ഓർമ്മകൾക്കൊപ്പം സൂക്ഷിച്ച ശബ്ദങ്ങളും റെക്കോർഡിംഗുകളും കേൾക്കൂ.",
      recordMemory: "+ ഒരു ഓർമ്മ റെക്കോർഡ് ചെയ്യുക",
      noVoiceMemories: "ഇതുവരെ ശബ്ദ ഓർമ്മകളില്ല",
      useVoiceRecorder:
        "ആദ്യ റെക്കോർഡിംഗ് സംരക്ഷിക്കാൻ Add Memory-യിലെ വോയ്സ് റെക്കോർഡർ ഉപയോഗിക്കുക.",
      goToAddMemory: "ഓർമ്മ ചേർക്കാൻ പോകുക",
      viewMemory: "ഓർമ്മ കാണുക →",
      visualStory: "നിങ്ങളുടെ ചിത്രങ്ങളുടെ കഥ",
      photoMemoriesTitle: "ഫോട്ടോ ഓർമ്മകൾ",
      browsePhotos: "സംരക്ഷിച്ച ഓർമ്മകളോട് ചേർത്ത ഫോട്ടോകൾ കാണുക.",
      addPhoto: "+ ഫോട്ടോ ചേർക്കുക",
      noPhotoMemories: "ഇതുവരെ ഫോട്ടോ ഓർമ്മകളില്ല",
      addPhotoToGallery:
        "നിങ്ങളുടെ ഗാലറി നിർമ്മിക്കാൻ ഓർമ്മ സൃഷ്ടിക്കുമ്പോൾ ഫോട്ടോ ചേർക്കുക.",
      savedMemory: "സംരക്ഷിച്ച ഓർമ്മ",
      settings: "ക്രമീകരണങ്ങൾ",
      settingsDescription:
        "പ്രദർശന ഭാഷ നിയന്ത്രിക്കുകയും അക്കൗണ്ട് വിവരങ്ങൾ പരിശോധിക്കുകയും ചെയ്യുക.",
      displayLanguage: "പ്രദർശന ഭാഷ",
      chooseLanguage: "Living Memory AI-യിൽ ഉപയോഗിക്കുന്ന ഭാഷ തിരഞ്ഞെടുക്കുക.",
      signedInAccount: "സൈൻ ഇൻ ചെയ്ത അക്കൗണ്ട്",
      currentAccount: "ഈ ഓർമ്മസ്ഥലത്തിനുള്ള നിങ്ങളുടെ നിലവിലെ അക്കൗണ്ട്.",
      accountId: "അക്കൗണ്ട് ID",
      accountIdDescription:
        "സംരക്ഷിച്ച ഓർമ്മകളെ അക്കൗണ്ടുമായി ബന്ധിപ്പിക്കാൻ ആപ്പ് ഉപയോഗിക്കുന്നു.",
      backToDashboard: "ഡാഷ്ബോർഡിലേക്ക് മടങ്ങുക",
      imageFormatError: "JPG, PNG, WEBP അല്ലെങ്കിൽ GIF ചിത്രം തിരഞ്ഞെടുക്കുക.",
      recordMemoryButton: "ഓർമ്മ റെക്കോർഡ് ചെയ്യുക",
      transcriptAdded: "ട്രാൻസ്ക്രിപ്റ്റ് ചേർത്തു",
      imageUploadError: "ചിത്രം അപ്‌ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല.",
      profileNameRequired: "പ്രൊഫൈൽ പേര് നൽകുക.",
      relationshipRequired: "ബന്ധം നൽകുക.",
      loginRequired: "ആദ്യം ലോഗിൻ ചെയ്യുക.",
      profileLoadError: "പ്രൊഫൈലുകൾ ലോഡ് ചെയ്യാനായില്ല.",
    },
  };
  const wt =
    workspaceTextTranslations[language] || workspaceTextTranslations.English;

  const dashboardNavTranslations = {
    English: {
      dashboard: "Dashboard",
      memories: "Memories",
      profiles: "Profiles",
      timeline: "Timeline",
      chat: "AI Chat",
      voice: "Voice Memories",
      photos: "Photo Memories",
      capsules: "Time Capsules",
      settings: "Settings",
    },
    Kannada: {
      dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      memories: "ನೆನಪುಗಳು",
      profiles: "ಪ್ರೊಫೈಲ್‌ಗಳು",
      timeline: "ಕಾಲರೇಖೆ",
      chat: "AI ಚಾಟ್",
      voice: "ಧ್ವನಿ ನೆನಪುಗಳು",
      photos: "ಫೋಟೋ ನೆನಪುಗಳು",
      capsules: "ಟೈಮ್ ಕ್ಯಾಪ್ಸೂಲ್‌ಗಳು",
      settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    },
    Hindi: {
      dashboard: "डैशबोर्ड",
      memories: "यादें",
      profiles: "प्रोफ़ाइल",
      timeline: "समयरेखा",
      chat: "AI चैट",
      voice: "वॉइस यादें",
      photos: "फोटो यादें",
      capsules: "टाइम कैप्सूल",
      settings: "सेटिंग्स",
    },
    Tamil: {
      dashboard: "டாஷ்போர்டு",
      memories: "நினைவுகள்",
      profiles: "சுயவிவரங்கள்",
      timeline: "காலவரிசை",
      chat: "AI அரட்டை",
      voice: "குரல் நினைவுகள்",
      photos: "புகைப்பட நினைவுகள்",
      capsules: "டைம் கேப்சூல்கள்",
      settings: "அமைப்புகள்",
    },
    Malayalam: {
      dashboard: "ഡാഷ്ബോർഡ്",
      memories: "ഓർമ്മകൾ",
      profiles: "പ്രൊഫൈലുകൾ",
      timeline: "കാലരേഖ",
      chat: "AI ചാറ്റ്",
      voice: "ശബ്ദ ഓർമ്മകൾ",
      photos: "ഫോട്ടോ ഓർമ്മകൾ",
      capsules: "ടൈം ക്യാപ്സ്യൂളുകൾ",
      settings: "ക്രമീകരണങ്ങൾ",
    },
  };
  const dashboardNav =
    dashboardNavTranslations[language] || dashboardNavTranslations.English;
  const dashboardNavItems = [
    { id: "dashboard", label: dashboardNav.dashboard, icon: "▦" },
    { id: "memories", label: dashboardNav.memories, icon: "✧" },
    { id: "profiles", label: dashboardNav.profiles, icon: "♧" },
    { id: "timeline", label: dashboardNav.timeline, icon: "◷" },
    { id: "chat", label: dashboardNav.chat, icon: "✉" },
    { id: "voice", label: dashboardNav.voice, icon: "♫" },
    { id: "photos", label: dashboardNav.photos, icon: "▧" },
    { id: "capsules", label: dashboardNav.capsules, icon: "⌛" },
    { id: "grandparents", label: wt.grandparentsMode, icon: "❤️" },
    { id: "settings", label: dashboardNav.settings, icon: "⚙" },
  ];
  // FAMILY MEMBER NAVIGATION
  const familyAllowedPages = [
    "dashboard",
    "memories",
    "chat",
    "voice",
    "photos",
  ];

  const visibleDashboardNavItems =
    accountType === "family"
      ? dashboardNavItems.filter((item) => familyAllowedPages.includes(item.id))
      : dashboardNavItems;
  const dashboardPageTitle =
    visibleDashboardNavItems.find((item) => item.id === activePage)?.label ||
    dashboardNav.dashboard;
  useEffect(() => {
    if (accountType === "family" && !familyAllowedPages.includes(activePage)) {
      setActivePage("dashboard");
    }
  }, [accountType, activePage]);
  const profileTranslations = {
    English: {
      label: "👥 RELATIONSHIP PROFILES",
      title: "People Behind Your Memories",
      description: "Organize memories around the people who matter most.",
      mother: "Mother",
      motherDescription:
        "Family memories, stories, advice and special moments.",
      father: "Father",
      fatherDescription:
        "Important experiences, conversations and family memories.",
      viewMemories: "View Memories →",
      generateLifeStory: "📖 Generate AI Life Story",
    },
    Kannada: {
      label: "👥 ಸಂಬಂಧಗಳ ಪ್ರೊಫೈಲ್‌ಗಳು",
      title: "ನಿಮ್ಮ ನೆನಪುಗಳ ಹಿಂದಿರುವ ಜನರು",
      description: "ನಿಮಗೆ ಮುಖ್ಯವಾದ ಜನರ ಸುತ್ತ ನಿಮ್ಮ ನೆನಪುಗಳನ್ನು ಆಯೋಜಿಸಿ.",
      mother: "ತಾಯಿ",
      motherDescription:
        "ಕುಟುಂಬದ ನೆನಪುಗಳು, ಕಥೆಗಳು, ಸಲಹೆಗಳು ಮತ್ತು ವಿಶೇಷ ಕ್ಷಣಗಳು.",
      father: "ತಂದೆ",
      fatherDescription: "ಪ್ರಮುಖ ಅನುಭವಗಳು, ಸಂಭಾಷಣೆಗಳು ಮತ್ತು ಕುಟುಂಬದ ನೆನಪುಗಳು.",
      viewMemories: "ನೆನಪುಗಳನ್ನು ನೋಡಿ →",
      generateLifeStory: "📖 AI ಜೀವನ ಕಥೆ ರಚಿಸಿ",
    },
    Hindi: {
      label: "👥 रिश्तों की प्रोफ़ाइल",
      title: "आपकी यादों के पीछे के लोग",
      description: "अपने महत्वपूर्ण लोगों से जुड़ी यादों को व्यवस्थित करें।",
      mother: "माँ",
      motherDescription: "परिवार की यादें, कहानियाँ, सलाह और खास पल।",
      father: "पिता",
      fatherDescription: "महत्वपूर्ण अनुभव, बातचीत और पारिवारिक यादें।",
      viewMemories: "यादें देखें →",
      generateLifeStory: "📖 AI जीवन कहानी बनाएं",
    },
    Tamil: {
      label: "👥 உறவினர் சுயவிவரங்கள்",
      title: "உங்கள் நினைவுகளுக்குப் பின்னால் உள்ளவர்கள்",
      description:
        "உங்களுக்கு முக்கியமானவர்களுடன் தொடர்புடைய நினைவுகளை ஒழுங்குபடுத்துங்கள்.",
      mother: "அம்மா",
      motherDescription:
        "குடும்ப நினைவுகள், கதைகள், ஆலோசனைகள் மற்றும் சிறப்பான தருணங்கள்.",
      father: "அப்பா",
      fatherDescription:
        "முக்கிய அனுபவங்கள், உரையாடல்கள் மற்றும் குடும்ப நினைவுகள்.",
      viewMemories: "நினைவுகளைக் காண்க →",
      generateLifeStory: "📖 AI வாழ்க்கைக் கதையை உருவாக்கு",
    },
    Malayalam: {
      label: "👥 ബന്ധങ്ങളുടെ പ്രൊഫൈലുകൾ",
      title: "നിങ്ങളുടെ ഓർമ്മകൾക്ക് പിന്നിലെ ആളുകൾ",
      description:
        "നിങ്ങൾക്ക് പ്രധാനപ്പെട്ട ആളുകളുമായി ബന്ധപ്പെട്ട ഓർമ്മകൾ ക്രമീകരിക്കൂ.",
      mother: "അമ്മ",
      motherDescription: "കുടുംബ ഓർമ്മകൾ, കഥകൾ, ഉപദേശങ്ങൾ, പ്രത്യേക നിമിഷങ്ങൾ.",
      father: "അച്ഛൻ",
      fatherDescription: "പ്രധാന അനുഭവങ്ങൾ, സംഭാഷണങ്ങൾ, കുടുംബ ഓർമ്മകൾ.",
      viewMemories: "ഓർമ്മകൾ കാണുക →",
      generateLifeStory: "📖 AI ജീവിതകഥ സൃഷ്ടിക്കുക",
    },
  };

  const profileUi =
    profileTranslations[language] || profileTranslations.English;

  const profileMoreTranslations = {
    English: {
      mom: "Mom",
      dad: "Dad",
      defaultDescription: "Personal memories and important moments.",
      addProfile: "Add Profile",
      addProfileDescription:
        "Create a profile for someone important in your life.",
      createProfile: "+ Create Profile",
      createRelationshipProfile: "Create Relationship Profile",
      name: "Name",
      relationship: "Relationship",
      description: "Description",
      creating: "Creating...",
      cancel: "Cancel",
      writingLifeStory: "Writing life story...",
      lifeStoryTitle: "📖 {name}'s Life Story",
      copyLifeStory: "📋 Copy Life Story",
      copySuccess: "Life story copied successfully! 💗",
      copyFail:
        "Copy failed. Please select the story text and copy it manually.",
    },
    Kannada: {
      mom: "ಅಮ್ಮ",
      dad: "ಅಪ್ಪ",
      defaultDescription: "ವೈಯಕ್ತಿಕ ನೆನಪುಗಳು ಮತ್ತು ಪ್ರಮುಖ ಕ್ಷಣಗಳು.",
      addProfile: "ಪ್ರೊಫೈಲ್ ಸೇರಿಸಿ",
      addProfileDescription:
        "ನಿಮ್ಮ ಜೀವನದಲ್ಲಿ ಮುಖ್ಯವಾದ ವ್ಯಕ್ತಿಗಾಗಿ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ.",
      createProfile: "+ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ",
      createRelationshipProfile: "ಸಂಬಂಧದ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ",
      name: "ಹೆಸರು",
      relationship: "ಸಂಬಂಧ",
      description: "ವಿವರಣೆ",
      creating: "ರಚಿಸಲಾಗುತ್ತಿದೆ...",
      cancel: "ರದ್ದುಮಾಡಿ",
      writingLifeStory: "ಜೀವನ ಕಥೆ ಬರೆಯಲಾಗುತ್ತಿದೆ...",
      lifeStoryTitle: "📖 {name} ಅವರ ಜೀವನ ಕಥೆ",
      copyLifeStory: "📋 ಜೀವನ ಕಥೆಯನ್ನು ನಕಲಿಸಿ",
      copySuccess: "ಜೀವನ ಕಥೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನಕಲಿಸಲಾಗಿದೆ! 💗",
      copyFail:
        "ನಕಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಕಥೆಯ ಪಠ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಕೈಯಾರೆ ನಕಲಿಸಿ.",
    },
    Hindi: {
      mom: "माँ",
      dad: "पापा",
      defaultDescription: "व्यक्तिगत यादें और महत्वपूर्ण पल।",
      addProfile: "प्रोफ़ाइल जोड़ें",
      addProfileDescription:
        "अपने जीवन के किसी महत्वपूर्ण व्यक्ति के लिए प्रोफ़ाइल बनाएं।",
      createProfile: "+ प्रोफ़ाइल बनाएं",
      createRelationshipProfile: "रिश्ते की प्रोफ़ाइल बनाएं",
      name: "नाम",
      relationship: "रिश्ता",
      description: "विवरण",
      creating: "बनाया जा रहा है...",
      cancel: "रद्द करें",
      writingLifeStory: "जीवन कहानी लिखी जा रही है...",
      lifeStoryTitle: "📖 {name} की जीवन कहानी",
      copyLifeStory: "📋 जीवन कहानी कॉपी करें",
      copySuccess: "जीवन कहानी सफलतापूर्वक कॉपी हो गई! 💗",
      copyFail:
        "कॉपी नहीं हो सकी। कहानी का टेक्स्ट चुनकर मैन्युअल रूप से कॉपी करें।",
    },
    Tamil: {
      mom: "அம்மா",
      dad: "அப்பா",
      defaultDescription: "தனிப்பட்ட நினைவுகளும் முக்கியமான தருணங்களும்.",
      addProfile: "சுயவிவரத்தைச் சேர்க்கவும்",
      addProfileDescription:
        "உங்கள் வாழ்க்கையில் முக்கியமான ஒருவருக்கான சுயவிவரத்தை உருவாக்கவும்.",
      createProfile: "+ சுயவிவரத்தை உருவாக்கவும்",
      createRelationshipProfile: "உறவு சுயவிவரத்தை உருவாக்கவும்",
      name: "பெயர்",
      relationship: "உறவு",
      description: "விளக்கம்",
      creating: "உருவாக்கப்படுகிறது...",
      cancel: "ரத்து செய்",
      writingLifeStory: "வாழ்க்கைக் கதை எழுதப்படுகிறது...",
      lifeStoryTitle: "📖 {name} அவர்களின் வாழ்க்கைக் கதை",
      copyLifeStory: "📋 வாழ்க்கைக் கதையை நகலெடு",
      copySuccess: "வாழ்க்கைக் கதை வெற்றிகரமாக நகலெடுக்கப்பட்டது! 💗",
      copyFail:
        "நகலெடுக்க முடியவில்லை. கதையின் உரையைத் தேர்ந்தெடுத்து கைமுறையாக நகலெடுக்கவும்.",
    },
    Malayalam: {
      mom: "അമ്മ",
      dad: "അച്ഛൻ",
      defaultDescription: "വ്യക്തിപരമായ ഓർമ്മകളും പ്രധാനപ്പെട്ട നിമിഷങ്ങളും.",
      addProfile: "പ്രൊഫൈൽ ചേർക്കുക",
      addProfileDescription:
        "നിങ്ങളുടെ ജീവിതത്തിലെ പ്രധാനപ്പെട്ട ഒരാൾക്കായി പ്രൊഫൈൽ സൃഷ്ടിക്കുക.",
      createProfile: "+ പ്രൊഫൈൽ സൃഷ്ടിക്കുക",
      createRelationshipProfile: "ബന്ധത്തിന്റെ പ്രൊഫൈൽ സൃഷ്ടിക്കുക",
      name: "പേര്",
      relationship: "ബന്ധം",
      description: "വിവരണം",
      creating: "സൃഷ്ടിക്കുന്നു...",
      cancel: "റദ്ദാക്കുക",
      writingLifeStory: "ജീവിതകഥ എഴുതുന്നു...",
      lifeStoryTitle: "📖 {name}-ന്റെ ജീവിതകഥ",
      copyLifeStory: "📋 ജീവിതകഥ പകർത്തുക",
      copySuccess: "ജീവിതകഥ വിജയകരമായി പകർത്തി! 💗",
      copyFail: "പകർത്താനായില്ല. കഥയിലെ വാചകം തിരഞ്ഞെടുത്ത് സ്വമേധയാ പകർത്തുക.",
    },
  };
  const profileMoreUi =
    profileMoreTranslations[language] || profileMoreTranslations.English;
  const deleteProfileTranslations = {
    English: {
      button: "🗑️ Delete Profile",
      title: (name) => `Delete ${name}?`,
      description: "Choose what to do with this profile's saved memories.",
      keep: "Keep memories as general memories",
      deleteAll: "Delete profile and all its memories",
      cancel: "Cancel",
      deleting: "Deleting profile...",
      keptMessage: "Profile deleted. Its memories are now general memories.",
      deletedMessage: "Profile and its memories deleted successfully.",
    },

    Kannada: {
      button: "🗑️ ಪ್ರೊಫೈಲ್ ಅಳಿಸಿ",
      title: (name) => `${name} ಪ್ರೊಫೈಲ್ ಅಳಿಸುವುದೇ?`,
      description:
        "ಈ ಪ್ರೊಫೈಲ್‌ಗೆ ಸಂಬಂಧಿಸಿದ ನೆನಪುಗಳ ಬಗ್ಗೆ ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?",
      keep: "ನೆನಪುಗಳನ್ನು ಸಾಮಾನ್ಯ ನೆನಪುಗಳಾಗಿ ಉಳಿಸಿ",
      deleteAll: "ಪ್ರೊಫೈಲ್ ಮತ್ತು ಅದರ ಎಲ್ಲಾ ನೆನಪುಗಳನ್ನು ಅಳಿಸಿ",
      cancel: "ರದ್ದುಮಾಡಿ",
      deleting: "ಪ್ರೊಫೈಲ್ ಅಳಿಸಲಾಗುತ್ತಿದೆ...",
      keptMessage:
        "ಪ್ರೊಫೈಲ್ ಅಳಿಸಲಾಗಿದೆ. ನೆನಪುಗಳನ್ನು ಸಾಮಾನ್ಯ ನೆನಪುಗಳಾಗಿ ಉಳಿಸಲಾಗಿದೆ.",
      deletedMessage: "ಪ್ರೊಫೈಲ್ ಮತ್ತು ಅದರ ನೆನಪುಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲಾಗಿದೆ.",
    },

    Hindi: {
      button: "🗑️ प्रोफ़ाइल हटाएँ",
      title: (name) => `${name} की प्रोफ़ाइल हटाएँ?`,
      description: "इस प्रोफ़ाइल से जुड़ी यादों के साथ आप क्या करना चाहते हैं?",
      keep: "यादों को सामान्य यादों के रूप में रखें",
      deleteAll: "प्रोफ़ाइल और उससे जुड़ी सभी यादें हटाएँ",
      cancel: "रद्द करें",
      deleting: "प्रोफ़ाइल हटाई जा रही है...",
      keptMessage:
        "प्रोफ़ाइल हटा दी गई। उसकी यादें सामान्य यादों के रूप में सुरक्षित हैं।",
      deletedMessage: "प्रोफ़ाइल और उसकी यादें सफलतापूर्वक हटा दी गईं।",
    },

    Tamil: {
      button: "🗑️ சுயவிவரத்தை நீக்கு",
      title: (name) => `${name} சுயவிவரத்தை நீக்கவா?`,
      description:
        "இந்தச் சுயவிவரத்துடன் இணைக்கப்பட்ட நினைவுகளுக்கு என்ன செய்ய விரும்புகிறீர்கள்?",
      keep: "நினைவுகளைப் பொதுவான நினைவுகளாக வைத்திரு",
      deleteAll: "சுயவிவரத்தையும் அதன் அனைத்து நினைவுகளையும் நீக்கு",
      cancel: "ரத்து செய்",
      deleting: "சுயவிவரம் நீக்கப்படுகிறது...",
      keptMessage:
        "சுயவிவரம் நீக்கப்பட்டது. அதன் நினைவுகள் பொதுவான நினைவுகளாக வைக்கப்பட்டுள்ளன.",
      deletedMessage: "சுயவிவரமும் அதன் நினைவுகளும் வெற்றிகரமாக நீக்கப்பட்டன.",
    },

    Malayalam: {
      button: "🗑️ പ്രൊഫൈൽ ഇല്ലാതാക്കുക",
      title: (name) => `${name} എന്ന പ്രൊഫൈൽ ഇല്ലാതാക്കണോ?`,
      description:
        "ഈ പ്രൊഫൈലുമായി ബന്ധിപ്പിച്ച ഓർമ്മകളെക്കുറിച്ച് എന്ത് ചെയ്യണം?",
      keep: "ഓർമ്മകൾ പൊതുവായ ഓർമ്മകളായി നിലനിർത്തുക",
      deleteAll: "പ്രൊഫൈലും അതിലെ എല്ലാ ഓർമ്മകളും ഇല്ലാതാക്കുക",
      cancel: "റദ്ദാക്കുക",
      deleting: "പ്രൊഫൈൽ ഇല്ലാതാക്കുന്നു...",
      keptMessage:
        "പ്രൊഫൈൽ ഇല്ലാതാക്കി. ഓർമ്മകൾ പൊതുവായ ഓർമ്മകളായി നിലനിർത്തി.",
      deletedMessage: "പ്രൊഫൈലും അതിലെ ഓർമ്മകളും വിജയകരമായി ഇല്ലാതാക്കി.",
    },
  };

  const deleteProfileUi =
    deleteProfileTranslations[language] || deleteProfileTranslations.English;
  const timelineTranslations = {
    English: {
      personalTitle: "🕰️ Personal Memory Timeline",
      unassignedTitle: "🕰️ Unassigned Memory Timeline",
      personTitleSuffix: "'s Memory Timeline",
      description:
        "Choose a person to explore only the memories linked to them.",
      showFor: "Show timeline for:",
      allProfiles: "All profiles",
      unassignedMemories: "Unassigned memories",
      noLinkedMemories: "No memories are linked to this selection yet.",
      noMemories: "No memories available yet.",
      dateUnavailable: "Date unavailable",
      unassignedMemory: "Unassigned memory",
    },
    Kannada: {
      personalTitle: "🕰️ ವೈಯಕ್ತಿಕ ನೆನಪುಗಳ ಕಾಲರೇಖೆ",
      unassignedTitle: "🕰️ ನಿಯೋಜಿಸದ ನೆನಪುಗಳ ಕಾಲರೇಖೆ",
      personTitleSuffix: " ಅವರ ನೆನಪುಗಳ ಕಾಲರೇಖೆ",
      description:
        "ಆ ವ್ಯಕ್ತಿಗೆ ಸಂಬಂಧಿಸಿದ ನೆನಪುಗಳನ್ನು ಮಾತ್ರ ನೋಡಲು ಒಬ್ಬರನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      showFor: "ಯಾರ ಕಾಲರೇಖೆಯನ್ನು ತೋರಿಸಬೇಕು:",
      allProfiles: "ಎಲ್ಲಾ ಪ್ರೊಫೈಲ್‌ಗಳು",
      unassignedMemories: "ನಿಯೋಜಿಸದ ನೆನಪುಗಳು",
      noLinkedMemories: "ಈ ಆಯ್ಕೆಗೆ ಇನ್ನೂ ಯಾವುದೇ ನೆನಪುಗಳನ್ನು ಲಿಂಕ್ ಮಾಡಿಲ್ಲ.",
      noMemories: "ಇನ್ನೂ ಯಾವುದೇ ನೆನಪುಗಳು ಲಭ್ಯವಿಲ್ಲ.",
      dateUnavailable: "ದಿನಾಂಕ ಲಭ್ಯವಿಲ್ಲ",
      unassignedMemory: "ನಿಯೋಜಿಸದ ನೆನಪು",
    },
    Hindi: {
      personalTitle: "🕰️ व्यक्तिगत यादों की समयरेखा",
      unassignedTitle: "🕰️ बिना प्रोफ़ाइल वाली यादों की समयरेखा",
      personTitleSuffix: " की यादों की समयरेखा",
      description: "किसी व्यक्ति से जुड़ी यादें देखने के लिए उसे चुनें।",
      showFor: "किसकी समयरेखा दिखाएं:",
      allProfiles: "सभी प्रोफ़ाइल",
      unassignedMemories: "बिना प्रोफ़ाइल वाली यादें",
      noLinkedMemories: "इस चयन से अभी कोई याद जुड़ी नहीं है।",
      noMemories: "अभी कोई याद उपलब्ध नहीं है।",
      dateUnavailable: "तारीख उपलब्ध नहीं है",
      unassignedMemory: "बिना प्रोफ़ाइल की याद",
    },
    Tamil: {
      personalTitle: "🕰️ தனிப்பட்ட நினைவுகளின் காலவரிசை",
      unassignedTitle: "🕰️ ஒதுக்கப்படாத நினைவுகளின் காலவரிசை",
      personTitleSuffix: " அவர்களின் நினைவுகளின் காலவரிசை",
      description:
        "ஒருவருடன் இணைக்கப்பட்ட நினைவுகளை மட்டும் காண அவரைத் தேர்ந்தெடுக்கவும்.",
      showFor: "காலவரிசையைக் காண்பிக்க:",
      allProfiles: "அனைத்து சுயவிவரங்களும்",
      unassignedMemories: "ஒதுக்கப்படாத நினைவுகள்",
      noLinkedMemories: "இந்தத் தேர்வுடன் இன்னும் நினைவுகள் இணைக்கப்படவில்லை.",
      noMemories: "இன்னும் நினைவுகள் எதுவும் இல்லை.",
      dateUnavailable: "தேதி கிடைக்கவில்லை",
      unassignedMemory: "ஒதுக்கப்படாத நினைவு",
    },
    Malayalam: {
      personalTitle: "🕰️ വ്യക്തിഗത ഓർമ്മകളുടെ കാലരേഖ",
      unassignedTitle: "🕰️ നിയോഗിക്കാത്ത ഓർമ്മകളുടെ കാലരേഖ",
      personTitleSuffix: "-ന്റെ ഓർമ്മകളുടെ കാലരേഖ",
      description:
        "ഒരു വ്യക്തിയുമായി ബന്ധിപ്പിച്ച ഓർമ്മകൾ മാത്രം കാണാൻ ആ വ്യക്തിയെ തിരഞ്ഞെടുക്കുക.",
      showFor: "കാലരേഖ കാണിക്കേണ്ടത്:",
      allProfiles: "എല്ലാ പ്രൊഫൈലുകളും",
      unassignedMemories: "നിയോഗിക്കാത്ത ഓർമ്മകൾ",
      noLinkedMemories:
        "ഈ തിരഞ്ഞെടുപ്പുമായി ഓർമ്മകളൊന്നും ഇതുവരെ ബന്ധിപ്പിച്ചിട്ടില്ല.",
      noMemories: "ഇതുവരെ ഓർമ്മകളൊന്നും ലഭ്യമല്ല.",
      dateUnavailable: "തീയതി ലഭ്യമല്ല",
      unassignedMemory: "നിയോഗിക്കാത്ത ഓർമ്മ",
    },
  };
  const timelineUi =
    timelineTranslations[language] || timelineTranslations.English;
  const languageLocales = {
    English: "en-US",
    Kannada: "kn-IN",
    Hindi: "hi-IN",
    Tamil: "ta-IN",
    Malayalam: "ml-IN",
  };
  const visibleMemories = memories.filter((memory) => {
    const matchesProfile =
      activeProfileFilter === null ||
      (activeProfileFilter === "unassigned"
        ? memory.profile_id == null
        : Number(memory.profile_id) === Number(activeProfileFilter));

    const matchesType =
      !memoryTypeFilter || memory.memory_type === memoryTypeFilter;

    const memoryDate = memory.created_at
      ? (() => {
          const date = new Date(memory.created_at);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          return `${year}-${month}-${day}`;
        })()
      : "";

    const matchesFromDate =
      !dateFromFilter || (memoryDate !== "" && memoryDate >= dateFromFilter);

    const matchesToDate =
      !dateToFilter || (memoryDate !== "" && memoryDate <= dateToFilter);

    return matchesProfile && matchesType && matchesFromDate && matchesToDate;
  });

  const selectedTimelineProfile = profiles.find(
    (profile) => String(profile.id) === String(timelineProfileId),
  );

  const timelineMemories = [...memories]
    .filter((memory) => {
      if (timelineProfileId === "unassigned") {
        return memory.profile_id == null;
      }
      if (!timelineProfileId) {
        return true;
      }
      return String(memory.profile_id) === String(timelineProfileId);
    })
    .sort(
      (a, b) =>
        new Date(a.created_at || 0).getTime() -
        new Date(b.created_at || 0).getTime(),
    );
  // =====================================================
  // IMAGE
  // =====================================================

  const handleImageSelect = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMemoryMessage(wt.imageFormatError);
      return;
    }

    setSelectedImage(file);

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImagePreview(URL.createObjectURL(file));
    setPhotoMetadata(null);
    setPhotoMetadataError("");
    setCheckingPhotoMetadata(true);
    setMemoryMessage("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await apiFetch(
        `${API}/memories/extract-photo-metadata`,
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not analyse photo metadata.");
      }

      setPhotoMetadata(data);
    } catch (error) {
      console.error("Photo metadata error:", error);
      setPhotoMetadataError(error.message || "Photo metadata analysis failed.");
    } finally {
      setCheckingPhotoMetadata(false);
    }
  };

  // Upload the selected photo after its memory record has been created.
  const uploadMemoryImage = async (memoryId) => {
    if (!selectedImage) return true;

    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("image", selectedImage);

      const response = await apiFetch(`${API}/memories/${memoryId}/image`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not upload image.");
      }

      return true;
    } catch (error) {
      console.error("Image upload error:", error);
      setMemoryMessage(error.message || "Could not upload image.");
      return false;
    } finally {
      setUploadingImage(false);
    }
  };

  // =====================================================
  // AUDIO
  // =====================================================

  const uploadMemoryAudio = async (memoryId) => {
    if (!selectedAudio) return true;

    setUploadingAudio(true);

    try {
      const formData = new FormData();

      formData.append("audio", selectedAudio, "memory.webm");

      const response = await apiFetch(`${API}/memories/${memoryId}/audio`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not upload audio.");
      }

      return true;
    } catch (error) {
      console.error("Audio upload error:", error);

      setMemoryMessage(error.message || "Could not upload audio.");

      return false;
    } finally {
      setUploadingAudio(false);
    }
  };

  // =====================================================
  // SIGNUP
  // =====================================================

  const handleSignup = async (event) => {
    event.preventDefault();

    setAuthMessage("");

    if (!authUsername.trim()) {
      setAuthMessage("Please enter your username.");
      return;
    }

    if (!authEmail.trim()) {
      setAuthMessage("Please enter your email.");
      return;
    }

    if (!authPassword.trim()) {
      setAuthMessage("Please enter your password.");
      return;
    }

    setAuthLoading(true);

    try {
      const response = await apiFetch(`${API}/users/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: authUsername.trim(),
          email: authEmail.trim(),
          password: authPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Signup failed.");
      }

      setAuthMessage("Account created successfully! Please login. 🎉");

      setShowSignup(false);
      setAuthPassword("");
    } catch (error) {
      console.error("Signup error:", error);

      setAuthMessage(error.message || "Could not connect to backend.");
    } finally {
      setAuthLoading(false);
    }
  };

  // =====================================================
  // LOGIN
  // =====================================================

  const handleLogin = async (event) => {
    event.preventDefault();

    setAuthMessage("");
    setAuthLoading(true);

    try {
      const response = await apiFetch(`${API}/users/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: authEmail.trim(),
          password: authPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Invalid email or password.");
      }

      const id = Number(data.user_id);
      if (!data.access_token) {
        throw new Error(
          "Login response did not include an authentication token.",
        );
      }
      localStorage.setItem("account_type", "owner");
      localStorage.removeItem("family_profile_id");
      setAccountType("owner");
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("loggedIn", "true");

      localStorage.setItem("user_id", String(id));

      localStorage.setItem("email", data.email || authEmail);

      localStorage.setItem("username", data.username || authUsername);

      setUserId(id);

      setAuthEmail(data.email || authEmail);

      setAuthUsername(data.username || authUsername);

      setLoggedIn(true);
      setAuthPassword("");
      setAuthMessage("Login successful! 🎉");
    } catch (error) {
      console.error("Login error:", error);

      setAuthMessage(error.message || "Could not connect to backend.");
    } finally {
      setAuthLoading(false);
    }
  };
  // =====================================================
  // LOAD FAMILY PROFILES FOR PIN LOGIN
  // =====================================================

  const loadFamilyProfiles = async (event) => {
    event.preventDefault();
    setFamilyLoginMessage("");
    setFamilyProfiles([]);

    if (!familyOwnerEmail.trim()) {
      setFamilyLoginMessage("Enter the owner's email address.");
      return;
    }

    setFamilyProfilesLoading(true);

    try {
      const response = await apiFetch(`${API}/users/family-profiles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner_email: familyOwnerEmail.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load family profiles.");
      }

      const availableProfiles = Array.isArray(data.profiles)
        ? data.profiles
        : [];

      setFamilyProfiles(availableProfiles);

      if (availableProfiles.length > 0) {
        setSelectedFamilyProfileId(String(availableProfiles[0].id));
        setFamilyLoginMessage("Select your profile and enter your PIN.");
      } else {
        setFamilyLoginMessage(
          "No family login PINs have been configured for this account yet.",
        );
      }
    } catch (error) {
      setFamilyLoginMessage(error.message || "Could not load family profiles.");
    } finally {
      setFamilyProfilesLoading(false);
    }
  };

  // =====================================================
  // FAMILY PIN LOGIN
  // =====================================================

  const handleFamilyLogin = async (event) => {
    event.preventDefault();
    setFamilyLoginMessage("");

    if (!selectedFamilyProfileId) {
      setFamilyLoginMessage("Please select your family profile.");
      return;
    }

    if (!/^\d{6}$/.test(familyLoginPin)) {
      setFamilyLoginMessage("Enter your six-digit PIN.");
      return;
    }

    setFamilyLoginLoading(true);

    try {
      const response = await apiFetch(`${API}/users/family-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner_email: familyOwnerEmail.trim(),
          profile_id: Number(selectedFamilyProfileId),
          pin: familyLoginPin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Family login failed.");
      }

      if (!data.access_token || !data.user_id || !data.profile_id) {
        throw new Error("The server returned incomplete login details.");
      }

      // Store this separate family session.
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("loggedIn", "true");
      localStorage.setItem("user_id", String(data.user_id));
      localStorage.setItem("username", data.username);
      localStorage.setItem("email", familyOwnerEmail.trim());
      localStorage.setItem("account_type", "family");
      localStorage.setItem("family_profile_id", String(data.profile_id));

      setAccountType("family");
      setUserId(Number(data.user_id));
      setAuthEmail(familyOwnerEmail.trim());
      setAuthUsername(data.username);
      setLoggedIn(true);

      setProfiles([]);
      setMemories([]);
      setMessages([]);
      setSearchResults([]);
      setActivePage("dashboard");

      setFamilyLoginPin("");
      setFamilyLoginMessage("");
      setShowFamilyDashboardLogin(false);
      setAuthPassword("");
    } catch (error) {
      setFamilyLoginMessage(error.message || "Family login failed.");
      setFamilyLoginPin("");
    } finally {
      setFamilyLoginLoading(false);
    }
  };
  const clearSelectedImage = () => {
    setSelectedImage(null);

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImagePreview("");
    setPhotoMetadata(null);
    setPhotoMetadataError("");
    setCheckingPhotoMetadata(false);
  };
  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_id");
    localStorage.removeItem("account_type");
    localStorage.removeItem("family_profile_id");
    setAccountType("owner");
    setShowFamilyDashboardLogin(false);
    setFamilyProfiles([]);
    setSelectedFamilyProfileId("");
    setFamilyLoginPin("");
    setFamilyLoginMessage("");
    localStorage.removeItem("email");

    localStorage.removeItem("username");

    setLoggedIn(false);
    setUserId(null);
    setMemories([]);
    setSearchResults([]);
    setMessages([]);
    setAuthPassword("");
    setAuthMessage("");

    clearSelectedImage();
    setSelectedAudio(null);

    setProfiles([]);
    setShowProfileForm(false);
    setProfileName("");
    setProfileRelationship("");
    setProfileDescription("");
    setProfileMessage("");
  };

  // =====================================================
  // LOAD MEMORIES
  // =====================================================

  const loadMemories = useCallback(async () => {
    const id = Number(localStorage.getItem("user_id"));

    if (!id) {
      setMemories([]);
      return;
    }

    try {
      const response = await apiFetch(`${API}/memories/?user_id=${id}`);

      if (!response.ok) {
        throw new Error("Could not load memories.");
      }

      const data = await response.json();

      setMemories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Could not load memories:", error);

      setMemories([]);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn || !userId) {
      setMemories([]);
      if (accountType === "family") setProfiles([]);
      return;
    }

    if (accountType === "family") {
      setProfiles([]);
    }

    let cancelled = false;

    const fetchMemories = async () => {
      try {
        const id = Number(localStorage.getItem("user_id"));

        if (!id || cancelled) return;

        const response = await apiFetch(`${API}/memories/?user_id=${id}`);

        if (!response.ok) {
          throw new Error("Could not load memories.");
        }

        const data = await response.json();

        if (!cancelled) {
          setMemories(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Could not load memories:", error);

        if (!cancelled) {
          setMemories([]);
        }
      }
    };

    fetchMemories();

    return () => {
      cancelled = true;
    };
  }, [loggedIn, userId, accountType]);
  // =====================================================
  // SAVE MEMORY
  // =====================================================

  const handleSaveMemory = async (event) => {
    event.preventDefault();

    setMemoryMessage("");

    if (!title.trim()) {
      setMemoryMessage("Please enter a memory title.");
      return;
    }

    if (!content.trim()) {
      setMemoryMessage("Please enter your memory.");
      return;
    }

    if (!userId) {
      setMemoryMessage("Please login first.");
      return;
    }

    setSaving(true);

    try {
      const response = await apiFetch(`${API}/memories/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          memory_type: memoryType,
          user_id: userId,
          profile_id: selectedProfileId ? Number(selectedProfileId) : null,
          hidden_from_profile_ids: hiddenFromProfileIds,
          photo_latitude: photoMetadata?.latitude ?? null,
          photo_longitude: photoMetadata?.longitude ?? null,
          photo_location_text: photoMetadata?.location_text ?? null,
          photo_capture_date: photoMetadata?.capture_date ?? null,
          photo_capture_date_source: photoMetadata?.capture_date_source ?? null,
          photo_gps_source: photoMetadata?.gps_source ?? null,
          photo_camera_make: photoMetadata?.camera_make ?? null,
          photo_camera_model: photoMetadata?.camera_model ?? null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not save memory.");
      }

      const memoryId = data.id;

      let imageUploaded = true;
      let audioUploaded = true;

      if (selectedImage) {
        imageUploaded = await uploadMemoryImage(memoryId);
      }

      if (selectedAudio) {
        audioUploaded = await uploadMemoryAudio(memoryId);
      }

      setTitle("");
      setContent("");
      setHiddenFromProfileIds([]);
      setMemoryType("personal");
      clearSelectedImage();
      setSelectedAudio(null);

      await loadMemories();

      if (imageUploaded && audioUploaded && selectedImage && selectedAudio) {
        setMemoryMessage("Memory, photo and voice saved successfully! 📸🎤");
      } else if (imageUploaded && audioUploaded && selectedImage) {
        setMemoryMessage("Memory and photo saved successfully! 📸");
      } else if (imageUploaded && audioUploaded && selectedAudio) {
        setMemoryMessage("Memory and voice saved successfully! 🎤");
      } else if (!imageUploaded) {
        setMemoryMessage("Memory saved, but image upload failed.");
      } else if (!audioUploaded) {
        setMemoryMessage("Memory saved, but voice upload failed.");
      } else {
        setMemoryMessage("Memory saved successfully! 💜");
      }
    } catch (error) {
      console.error("Save memory error:", error);

      setMemoryMessage(error.message || "Could not save memory.");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const searchMemories = useCallback(async () => {
    if (!userId) {
      setSearchResults([]);
      return;
    }

    if (!search.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await apiFetch(
        `${API}/memories/search?q=${encodeURIComponent(
          search.trim(),
        )}&user_id=${userId}`,
      );

      if (!response.ok) {
        throw new Error("Search failed.");
      }

      const data = await response.json();

      setSearchResults(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Search error:", error);

      setSearchResults([]);
    }
  }, [search, userId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchMemories();
    }, 400);

    return () => clearTimeout(timer);
  }, [searchMemories]);

  // =====================================================
  // EDIT MEMORY
  // =====================================================

  const startEditingMemory = (memory) => {
    setEditingMemoryId(memory.id);

    setEditTitle(memory.title || "");

    setEditContent(memory.content || "");

    setEditMemoryType(memory.memory_type || "personal");
    setEditProfileId(
      memory.profile_id != null ? String(memory.profile_id) : "",
    );
    setEditHiddenFromProfileIds(
      Array.isArray(memory.hidden_from_profile_ids)
        ? [
            ...new Set(
              memory.hidden_from_profile_ids
                .map(Number)
                .filter(Number.isFinite),
            ),
          ]
        : [],
    );

    setMemoryMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const cancelEditingMemory = () => {
    setEditingMemoryId(null);
    setEditTitle("");
    setEditContent("");
    setEditMemoryType("personal");
    setEditProfileId("");
    setEditHiddenFromProfileIds([]);
    setMemoryMessage("");
  };

  const handleUpdateMemory = async (event) => {
    event.preventDefault();

    if (!editingMemoryId) return;

    if (!editTitle.trim()) {
      setMemoryMessage("Please enter a memory title.");
      return;
    }

    if (!editContent.trim()) {
      setMemoryMessage("Please enter the memory content.");
      return;
    }

    if (!userId) {
      setMemoryMessage("Please login first.");
      return;
    }

    setEditLoading(true);
    setMemoryMessage("");

    try {
      const response = await apiFetch(`${API}/memories/${editingMemoryId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent.trim(),
          memory_type: editMemoryType,
          user_id: userId,
          profile_id: editProfileId ? Number(editProfileId) : null,
          hidden_from_profile_ids: editHiddenFromProfileIds,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update memory.");
      }

      setMemoryMessage("Memory updated successfully! ✨");

      cancelEditingMemory();
      await loadMemories();
    } catch (error) {
      console.error("Update memory error:", error);

      setMemoryMessage(error.message || "Could not update memory.");
    } finally {
      setEditLoading(false);
    }
  };

  // =====================================================
  // DELETE MEMORY
  // =====================================================

  const handleDeleteMemory = async (memoryId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this memory?",
    );

    if (!confirmDelete) return;

    try {
      const response = await apiFetch(
        `${API}/memories/${memoryId}?user_id=${userId}`,
        {
          method: "DELETE",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not delete memory.");
      }

      await loadMemories();
    } catch (error) {
      console.error("Delete memory error:", error);

      setMemoryMessage(error.message || "Could not delete memory.");
    }
  };

  // =====================================================
  // AI
  // =====================================================

  const askAI = async (text = question) => {
    const prompt = text.trim();

    if (!prompt || !userId) return;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: prompt,
      },
    ]);

    setQuestion("");
    setLoadingAI(true);

    try {
      const response = await apiFetch(`${API}/memories/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          user_id: userId,
          question: prompt,
          profile_id: chatProfileId ? Number(chatProfileId) : null,
          language: language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "AI request failed.");
      }

      const answer =
        data.answer ||
        data.response ||
        data.message ||
        "I couldn't find an answer.";

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: answer,
        },
      ]);
    } catch (error) {
      console.error("AI error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "I couldn't connect to the AI service. Please make sure Ollama is running.",
        },
      ]);
    } finally {
      setLoadingAI(false);
    }
  };

  // =====================================================
  // AI VOICE REPLY — LOCAL KANNADA TTS
  // =====================================================

  const speakAIResponse = async (text) => {
    if (["Kannada", "Hindi", "Tamil", "Malayalam"].includes(language)) {
      try {
        const response = await fetch(`${TTS_API}/tts/speak`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            language,
          }),
        });

        if (!response.ok) {
          throw new Error("Local voice generation failed.");
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        audio.onended = () => {
          URL.revokeObjectURL(audioUrl);
        };

        audio.onerror = () => {
          URL.revokeObjectURL(audioUrl);
        };

        await audio.play();
        return;
      } catch (error) {
        console.error("AI voice error:", error);

        alert(
          "Could not generate the voice. " +
            "Please check that your local TTS server is running on port 8002.",
        );
        return;
      }
    }

    // For other languages, use an available offline browser voice.
    const synth = window.speechSynthesis;

    if (!synth) {
      alert("Voice is not supported in this browser.");
      return;
    }

    const languageCodes = {
      English: "en-IN",
      Hindi: "hi-IN",
      Tamil: "ta-IN",
      Malayalam: "ml-IN",
    };

    const target = languageCodes[language] || "en-IN";
    const voices = synth
      .getVoices()
      .filter((voice) => voice.localService === true);

    const voice =
      voices.find((v) => v.lang.toLowerCase() === target.toLowerCase()) ||
      voices.find((v) => v.lang.split("-")[0] === target.split("-")[0]);

    if (!voice) {
      alert(`No offline ${language} voice is available yet.`);
      return;
    }

    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.95;

    synth.speak(utterance);
  };

  // =====================================================
  // LANGUAGE CHANGE
  // =====================================================

  const handleLanguageChange = (event) => {
    const selectedLanguage = event.target.value;

    setLanguage(selectedLanguage);

    localStorage.setItem("language", selectedLanguage);
  };

  // =====================================================
  // LOAD PROFILES
  // =====================================================

  useEffect(() => {
    if (!loggedIn || !userId) return;

    let cancelled = false;

    const fetchProfiles = async () => {
      try {
        const id = Number(localStorage.getItem("user_id"));

        if (!id || cancelled) return;

        const response = await apiFetch(`${API}/profiles/?user_id=${id}`);

        if (!response.ok) {
          throw new Error("Could not load profiles.");
        }

        const data = await response.json();

        if (!cancelled) {
          setProfiles(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Could not load profiles:", error);

        if (!cancelled) {
          setProfiles([]);
        }
      }
    };

    fetchProfiles();

    return () => {
      cancelled = true;
    };
  }, [loggedIn, userId]);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });

  const toggleTheme = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);
  // =====================================================
  // CREATE PROFILE
  // =====================================================

  const createProfile = async (event) => {
    event.preventDefault();

    setProfileMessage("");

    if (!profileName.trim()) {
      setProfileMessage("Please enter a profile name.");
      return;
    }

    if (!profileRelationship.trim()) {
      setProfileMessage("Please enter the relationship.");
      return;
    }

    if (!userId) {
      setProfileMessage("Please login first.");
      return;
    }

    setProfileLoading(true);

    try {
      const response = await apiFetch(`${API}/profiles/?user_id=${userId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: userId,
          name: profileName.trim(),
          relationship_type: profileRelationship.trim(),
          description: profileDescription.trim() || null,
          photo_url: null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorDetails =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail, null, 2);

        throw new Error(
          errorDetails ||
            `Could not create profile. Status: ${response.status}`,
        );
      }

      setProfiles((previous) => [...previous, data]);
      setProfileName("");
      setProfileRelationship("");
      setProfileDescription("");
      setShowProfileForm(false);
      setProfileMessage("Profile created successfully! 🎉");
    } catch (error) {
      console.error("Profile creation error:", error);
      setProfileMessage(error.message || "Could not create profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  // =====================================================
  // GENERATE AI LIFE STORY
  // =====================================================

  const generateLifeStory = async (profile) => {
    if (!userId) {
      setLifeStoryErrors((previous) => ({
        ...previous,
        [profile.id]: "Please log in first.",
      }));
      return;
    }

    setLifeStoryLoadingId(profile.id);

    setLifeStoryErrors((previous) => ({
      ...previous,
      [profile.id]: "",
    }));

    try {
      const response = await apiFetch(
        `${API}/profiles/${profile.id}/life-story?user_id=${userId}`,
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not generate life story.");
      }

      setLifeStories((previous) => ({
        ...previous,
        [profile.id]: data.story,
      }));
    } catch (error) {
      console.error("Life story error:", error);

      setLifeStoryErrors((previous) => ({
        ...previous,
        [profile.id]: error.message || "Something went wrong.",
      }));
    } finally {
      setLifeStoryLoadingId(null);
    }
  };
  // =====================================================
  // DELETE PROFILE
  // =====================================================

  const confirmDeleteProfile = async (deleteMemories) => {
    if (!profileToDelete || !userId || deletingProfile) return;

    const profileId = Number(profileToDelete.id);

    setDeletingProfile(true);
    setProfileDeleteError("");

    try {
      const response = await apiFetch(
        `${API}/profiles/${profileId}?user_id=${userId}&delete_memories=${deleteMemories}`,
        {
          method: "DELETE",
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Could not delete profile.");
      }

      setProfiles((previous) =>
        previous.filter((profile) => Number(profile.id) !== profileId),
      );

      if (deleteMemories) {
        setMemories((previous) =>
          previous.filter((memory) => Number(memory.profile_id) !== profileId),
        );

        setSearchResults((previous) =>
          previous.filter((memory) => Number(memory.profile_id) !== profileId),
        );
      } else {
        const unassignProfile = (items) =>
          items.map((memory) =>
            Number(memory.profile_id) === profileId
              ? { ...memory, profile_id: null }
              : memory,
          );

        setMemories((previous) => unassignProfile(previous));
        setSearchResults((previous) => unassignProfile(previous));
      }

      setActiveProfileFilter((previous) =>
        previous !== null && Number(previous) === profileId ? null : previous,
      );

      setTimelineProfileId((previous) =>
        Number(previous) === profileId ? "" : previous,
      );

      setSelectedProfileId((previous) =>
        Number(previous) === profileId ? "" : previous,
      );

      setChatProfileId((previous) =>
        Number(previous) === profileId ? "" : previous,
      );

      setLifeStories((previous) => {
        const updated = { ...previous };
        delete updated[profileId];
        return updated;
      });

      setLifeStoryErrors((previous) => {
        const updated = { ...previous };
        delete updated[profileId];
        return updated;
      });

      setProfileToDelete(null);
      setProfileDeleteError("");

      window.alert(
        deleteMemories
          ? deleteProfileUi.deletedMessage
          : deleteProfileUi.keptMessage,
      );
    } catch (error) {
      console.error("Profile deletion error:", error);
      setProfileDeleteError(error.message || "Could not delete profile.");
    } finally {
      setDeletingProfile(false);
    }
  };

  // =====================================================
  // MEMORY TYPES
  // =====================================================

  const memoryTypes = [
    {
      value: "personal",
      label: ui.personal,
    },
    {
      value: "college",
      label: ui.college,
    },
    {
      value: "family",
      label: ui.family,
    },
    {
      value: "friends",
      label: ui.friends,
    },
    {
      value: "achievement",
      label: ui.achievement,
    },
    {
      value: "project",
      label: ui.project,
    },
    {
      value: "food",
      label: ui.food,
    },
    {
      value: "travel",
      label: ui.travel,
    },
    {
      value: "other",
      label: ui.other,
    },
  ];
  // =====================================================
  // SAVE FAMILY PROFILE PIN
  // =====================================================

  const saveFamilyPin = async (event) => {
    event.preventDefault();

    const profileId = Number(pinProfileId);

    if (!/^\d{6}$/.test(familyPin)) {
      setFamilyPinError("PIN must contain exactly 6 digits.");
      return;
    }

    if (familyPin !== confirmFamilyPin) {
      setFamilyPinError("PINs do not match.");
      return;
    }

    if (!userId || !profileId) return;

    setFamilyPinSaving(true);
    setFamilyPinError("");

    try {
      const response = await apiFetch(
        `${API}/profiles/${profileId}/pin?user_id=${userId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ pin: familyPin }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Could not save PIN.");
      }

      setProfiles((previous) =>
        previous.map((profile) =>
          Number(profile.id) === profileId
            ? { ...profile, pin_enabled: true }
            : profile,
        ),
      );

      setFamilyPin("");
      setConfirmFamilyPin("");
      setPinProfileId(null);

      window.alert("Family PIN saved successfully.");
    } catch (error) {
      setFamilyPinError(error.message || "Could not save PIN.");
    } finally {
      setFamilyPinSaving(false);
    }
  };

  // =====================================================
  // REMOVE FAMILY PROFILE PIN
  // =====================================================

  const removeFamilyPin = async (profileId) => {
    if (!window.confirm("Remove family login PIN for this profile?")) {
      return;
    }

    setFamilyPinSaving(true);
    setFamilyPinError("");

    try {
      const response = await apiFetch(
        `${API}/profiles/${profileId}/pin?user_id=${userId}`,
        { method: "DELETE" },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Could not remove PIN.");
      }

      setProfiles((previous) =>
        previous.map((profile) =>
          Number(profile.id) === Number(profileId)
            ? { ...profile, pin_enabled: false }
            : profile,
        ),
      );

      setPinProfileId(null);
      window.alert("Family PIN removed successfully.");
    } catch (error) {
      setFamilyPinError(error.message || "Could not remove PIN.");
    } finally {
      setFamilyPinSaving(false);
    }
  };
  // =====================================================
  // LOGIN / SIGNUP PAGE
  // =====================================================

  if (!loggedIn) {
    return (
      <div className="app">
        <header className="header">
          <div className="brand">
            <div className="brand-icon">🧠</div>

            <div>
              <h1>Living Memory AI</h1>

              <p>{ui.memoriesLive}</p>
            </div>
          </div>
          <button
            type="button"
            className="theme-toggle theme-toggle-login"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀️ Light mode" : "🌙 Dark mode"}
          </button>
        </header>

        <main className="auth-container">
          <section className="auth-card">
            {!showSignup ? (
              <>
                <span className="hero-badge">✨ {ui.welcome}</span>

                <h2>{ui.preserveStory}</h2>

                <p className="auth-subtitle">{ui.welcomeText}</p>

                <form onSubmit={handleLogin}>
                  <input
                    type="email"
                    placeholder={ui.email}
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                    required
                  />

                  <input
                    type="password"
                    placeholder={ui.password}
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                    required
                  />

                  <button type="submit" disabled={authLoading}>
                    {authLoading ? ui.loggingIn : ui.login}
                  </button>
                </form>

                {authMessage && <p className="message">{authMessage}</p>}

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setShowSignup(true);
                    setAuthMessage("");
                  }}
                >
                  {ui.signup}
                </button>
              </>
            ) : (
              <>
                <span className="hero-badge">✨ {ui.startJourney}</span>

                <h2>{ui.createAccount}</h2>

                <p className="auth-subtitle">{ui.createText}</p>

                <form onSubmit={handleSignup}>
                  <input
                    type="text"
                    placeholder={ui.username}
                    value={authUsername}
                    onChange={(event) => setAuthUsername(event.target.value)}
                    required
                  />

                  <input
                    type="email"
                    placeholder={ui.email}
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                    required
                  />

                  <input
                    type="password"
                    placeholder={ui.password}
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                    required
                  />

                  <button type="submit" disabled={authLoading}>
                    {authLoading ? ui.creating : ui.createAccount}
                  </button>
                </form>

                {authMessage && <p className="message">{authMessage}</p>}

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setShowSignup(false);
                    setAuthMessage("");
                  }}
                >
                  {ui.alreadyAccount}
                </button>
              </>
            )}
          </section>
        </main>
      </div>
    );
  }

  // =====================================================
  // MAIN WEBSITE
  // =====================================================

  return (
    <div className="lm-app-shell">
      <aside className={`lm-sidebar ${sidebarOpen ? "lm-sidebar-open" : ""}`}>
        <div className="lm-brand">
          <div className="lm-brand-mark">🧠</div>
          <div>
            <strong>Living Memory AI</strong>
            <small>{wt.brandTagline}</small>
          </div>
        </div>

        <div className="lm-sidebar-label">{wt.workspace}</div>
        <nav className="lm-side-nav" aria-label={ui.mainNavigation}>
          {visibleDashboardNavItems.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`lm-nav-item ${activePage === item.id ? "active" : ""}`}
              aria-current={activePage === item.id ? "page" : undefined}
              onClick={() => {
                setActivePage(item.id);
                setSidebarOpen(false);
              }}
            >
              <span className="lm-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {activePage === item.id && <span className="lm-nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="lm-sidebar-bottom">
          <div className="lm-sidebar-note">
            <span>✦</span>
            <p>{wt.sidebarNote}</p>
          </div>
          <button type="button" className="lm-logout" onClick={handleLogout}>
            <span>↪</span>
            {ui.logout}
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="lm-sidebar-backdrop"
          aria-label={wt.closeNavigation}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="lm-main-column">
        <header className="lm-topbar">
          <button
            type="button"
            className="lm-mobile-menu"
            aria-label={wt.openNavigation}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            ☰
          </button>
          <div className="lm-page-heading">
            <span className="lm-breadcrumb">{wt.breadcrumb}</span>
            <h1>{dashboardPageTitle}</h1>
          </div>
          <div className="lm-topbar-actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
            </button>
            <label className="lm-language-control">
              <span>🌐</span>
              <select
                value={language}
                onChange={handleLanguageChange}
                aria-label={wt.selectLanguage}
              >
                {languages.map((item) => (
                  <option key={item.code} value={item.name}>
                    {item.native}
                  </option>
                ))}
              </select>
            </label>
            <div className="lm-user-chip">
              <span className="lm-user-avatar">
                {(authUsername || authEmail || "U").charAt(0).toUpperCase()}
              </span>
              <span>{authUsername || authEmail || ui.myAccount}</span>
            </div>
          </div>
        </header>

        <main className="lm-content">
          {activePage === "capsules" && (
            <TimeCapsules
              apiBaseUrl={API}
              userId={userId}
              profiles={profiles}
              memories={memories}
              language={language}
            />
          )}
          {activePage === "grandparents" && (
            <GrandparentsMode
              apiBaseUrl={API}
              userId={userId}
              memories={memories}
              profiles={profiles}
              language={language}
            />
          )}

          {activePage === "dashboard" && (
            <section className="lm-dashboard-page">
              <div className="lm-welcome">
                <div>
                  <span className="lm-eyebrow">{wt.personalMemorySpace}</span>
                  <h2>
                    {wt.welcomeBack}
                    {authUsername ? `, ${authUsername}` : ""} 💜
                  </h2>
                  <p>{wt.welcomeDescription}</p>
                </div>

                {accountType !== "family" && (
                  <div className="lm-welcome-actions">
                    <button
                      type="button"
                      className="secondary-button lm-family-login-trigger"
                      aria-expanded={showFamilyDashboardLogin}
                      aria-controls="family-dashboard-login-panel"
                      onClick={() => {
                        setFamilyOwnerEmail(
                          localStorage.getItem("email") || authEmail,
                        );
                        setFamilyProfiles([]);
                        setSelectedFamilyProfileId("");
                        setFamilyLoginPin("");
                        setFamilyLoginMessage("");
                        setShowFamilyDashboardLogin((current) => !current);
                      }}
                    >
                      {showFamilyDashboardLogin
                        ? "Close Family Login"
                        : "♡ Family Login"}
                    </button>

                    <button
                      type="button"
                      className="primary-button lm-add-main"
                      onClick={() => setActivePage("memories")}
                    >
                      {wt.addMemory}
                    </button>
                  </div>
                )}
              </div>

              {accountType !== "family" && showFamilyDashboardLogin && (
                <section
                  id="family-dashboard-login-panel"
                  className="lm-panel family-dashboard-login-panel"
                  aria-labelledby="family-dashboard-login-title"
                >
                  <div className="lm-panel-heading">
                    <div>
                      <span className="lm-eyebrow">FAMILY ACCESS</span>
                      <h3 id="family-dashboard-login-title">
                        Family Member Login
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="lm-text-button"
                      onClick={() => {
                        setShowFamilyDashboardLogin(false);
                        setFamilyProfiles([]);
                        setSelectedFamilyProfileId("");
                        setFamilyLoginPin("");
                        setFamilyLoginMessage("");
                      }}
                    >
                      Close
                    </button>
                  </div>

                  <form
                    className="family-dashboard-login-form"
                    onSubmit={loadFamilyProfiles}
                  >
                    <label htmlFor="dashboard-family-owner-email">
                      Owner's email address
                    </label>
                    <input
                      id="dashboard-family-owner-email"
                      type="email"
                      value={familyOwnerEmail}
                      onChange={(event) => {
                        setFamilyOwnerEmail(event.target.value);
                        setFamilyProfiles([]);
                        setSelectedFamilyProfileId("");
                        setFamilyLoginPin("");
                        setFamilyLoginMessage("");
                      }}
                      autoComplete="email"
                      required
                    />
                    <button type="submit" disabled={familyProfilesLoading}>
                      {familyProfilesLoading
                        ? "Loading profiles..."
                        : "Find Family Profiles"}
                    </button>
                  </form>

                  {familyProfiles.length > 0 && (
                    <form
                      className="family-dashboard-login-form"
                      onSubmit={handleFamilyLogin}
                    >
                      <label htmlFor="dashboard-family-profile">
                        Select your profile
                      </label>
                      <select
                        id="dashboard-family-profile"
                        value={selectedFamilyProfileId}
                        onChange={(event) => {
                          setSelectedFamilyProfileId(event.target.value);
                          setFamilyLoginPin("");
                          setFamilyLoginMessage("");
                        }}
                        required
                      >
                        {familyProfiles.map((profile) => (
                          <option key={profile.id} value={profile.id}>
                            {profile.name}
                            {profile.relationship_type
                              ? ` (${profile.relationship_type})`
                              : ""}
                          </option>
                        ))}
                      </select>

                      <label htmlFor="dashboard-family-pin">
                        Six-digit family PIN
                      </label>
                      <input
                        id="dashboard-family-pin"
                        type="password"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        autoComplete="current-password"
                        placeholder="Enter your 6-digit PIN"
                        value={familyLoginPin}
                        onChange={(event) =>
                          setFamilyLoginPin(
                            event.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        required
                      />
                      <button type="submit" disabled={familyLoginLoading}>
                        {familyLoginLoading
                          ? "Signing in..."
                          : "Login as Family Member"}
                      </button>
                    </form>
                  )}

                  {familyLoginMessage && (
                    <p className="message" role="alert">
                      {familyLoginMessage}
                    </p>
                  )}
                </section>
              )}

              <div className="lm-stat-grid">
                <button
                  type="button"
                  className="lm-stat-card"
                  onClick={() => setActivePage("memories")}
                >
                  <span className="lm-stat-icon">✧</span>
                  <span className="lm-stat-value">{memories.length}</span>
                  <span className="lm-stat-label">{wt.totalMemories}</span>
                  <span className="lm-stat-hint">{wt.openMemoryLibrary}</span>
                </button>
                {accountType !== "family" && (
                  <button
                    type="button"
                    className="lm-stat-card"
                    onClick={() => setActivePage("profiles")}
                  >
                    <span className="lm-stat-icon">♧</span>
                    <span className="lm-stat-value">{profiles.length}</span>
                    <span className="lm-stat-label">{wt.customProfiles}</span>
                    <span className="lm-stat-hint">{wt.explorePeople}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="lm-stat-card"
                  onClick={() => setActivePage("photos")}
                >
                  <span className="lm-stat-icon">▧</span>
                  <span className="lm-stat-value">
                    {memories.filter((memory) => memory.image_url).length}
                  </span>
                  <span className="lm-stat-label">{wt.photoMemories}</span>
                  <span className="lm-stat-hint">{wt.openPhotoGallery}</span>
                </button>
                <button
                  type="button"
                  className="lm-stat-card"
                  onClick={() => setActivePage("voice")}
                >
                  <span className="lm-stat-icon">♫</span>
                  <span className="lm-stat-value">
                    {memories.filter((memory) => memory.audio_url).length}
                  </span>
                  <span className="lm-stat-label">{wt.voiceMemories}</span>
                  <span className="lm-stat-hint">{wt.listenRecordings}</span>
                </button>
              </div>

              <div className="lm-dashboard-columns">
                <section className="lm-panel">
                  <div className="lm-panel-heading">
                    <div>
                      <span className="lm-eyebrow">{wt.yourCollection}</span>
                      <h3>{wt.recentMemories}</h3>
                    </div>
                    <button
                      type="button"
                      className="lm-text-button"
                      onClick={() => setActivePage("memories")}
                    >
                      {wt.viewAll}
                    </button>
                  </div>
                  {memories.length === 0 ? (
                    <div className="lm-empty">
                      <span>✧</span>
                      <h4>{wt.storyStarts}</h4>
                      <p>{wt.saveFirstMemory}</p>
                      {accountType !== "family" && (
                        <button
                          type="button"
                          className="primary-button"
                          onClick={() => setActivePage("memories")}
                        >
                          {wt.createFirstMemory}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="lm-recent-list">
                      {[...memories]
                        .sort(
                          (a, b) =>
                            new Date(b.created_at || 0).getTime() -
                            new Date(a.created_at || 0).getTime(),
                        )
                        .slice(0, 5)
                        .map((memory) => (
                          <button
                            type="button"
                            className="lm-recent-item"
                            key={memory.id}
                            onClick={() => {
                              setSearch(memory.title || "");
                              setActivePage("memories");
                            }}
                          >
                            <span className="lm-recent-symbol">
                              {memory.image_url
                                ? "▧"
                                : memory.audio_url
                                  ? "♫"
                                  : "✧"}
                            </span>
                            <span className="lm-recent-copy">
                              <strong>{memory.title}</strong>
                              <small>
                                {ui[memory.memory_type] ||
                                  memory.memory_type ||
                                  ui.personal}
                                {memory.created_at
                                  ? ` · ${new Date(memory.created_at).toLocaleDateString(languageLocales[language] || "en-US")}`
                                  : ""}
                              </small>
                            </span>
                            <span className="lm-recent-arrow">→</span>
                          </button>
                        ))}
                    </div>
                  )}
                </section>

                <section className="lm-panel lm-shortcuts">
                  <span className="lm-eyebrow">{wt.jumpBackIn}</span>
                  <h3>{wt.quickAccess}</h3>
                  <button type="button" onClick={() => setActivePage("chat")}>
                    <span>✉</span>
                    <div>
                      <strong>{wt.askYourAI}</strong>
                      <small>{wt.talkToSavedMemories}</small>
                    </div>
                    <b>→</b>
                  </button>
                  {accountType !== "family" && (
                    <button
                      type="button"
                      onClick={() => setActivePage("profiles")}
                    >
                      <span>♧</span>
                      <div>
                        <strong>{wt.peopleProfiles}</strong>
                        <small>{wt.exploreMemoriesByPerson}</small>
                      </div>
                      <b>→</b>
                    </button>
                  )}
                  {accountType !== "family" && (
                    <button
                      type="button"
                      onClick={() => setActivePage("timeline")}
                    >
                      <span>◷</span>
                      <div>
                        <strong>{wt.memoryTimeline}</strong>
                        <small>{wt.revisitByDate}</small>
                      </div>
                      <b>→</b>
                    </button>
                  )}
                  {accountType !== "family" && (
                    <button
                      type="button"
                      onClick={() => setActivePage("settings")}
                    >
                      <span>⚙</span>
                      <div>
                        <strong>{wt.preferences}</strong>
                        <small>{wt.manageLanguageAccount}</small>
                      </div>
                      <b>→</b>
                    </button>
                  )}
                </section>
              </div>
            </section>
          )}

          {activePage === "chat" && (
            <div className="lm-page-stack">
              {/* =================================================
            AI CHAT
        ================================================= */}
              <section className="chat-section">
                <h2>
                  {chatProfileId
                    ? `🧠 Chat with ${
                        profiles.find(
                          (profile) =>
                            String(profile.id) === String(chatProfileId),
                        )?.name || wt.selectedProfile
                      }`
                    : `🧠 ${ui.talkMemories}`}
                </h2>

                <p
                  style={{
                    margin: "0 0 14px",
                    fontSize: "14px",
                    fontWeight: 600,
                    opacity: 0.75,
                  }}
                >
                  🌐 {ui.aiResponses}{" "}
                  {languages.find((item) => item.name === language)?.native ||
                    language}
                </p>
                <label htmlFor="chat-profile">{wt.chatWith}</label>

                <select
                  id="chat-profile"
                  className="chat-input"
                  value={chatProfileId}
                  onChange={(event) => setChatProfileId(event.target.value)}
                >
                  <option value="">{wt.allMyMemories}</option>

                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
                <p
                  style={{
                    margin: "6px 0 14px",
                    fontSize: "13px",
                    opacity: 0.75,
                  }}
                >
                  {chatProfileId ? wt.aiSearchOnlyProfile : wt.aiSearchAll}
                </p>
                <textarea
                  className="chat-input"
                  placeholder={ui.askPlaceholder}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      askAI();
                    }
                  }}
                />

                <button
                  type="button"
                  className="primary-button"
                  onClick={() => askAI()}
                  disabled={loadingAI}
                >
                  {loadingAI ? ui.thinking : ui.askAI}
                </button>

                <div className="quick-questions">
                  {ui.quickQuestions.map((item) => (
                    <button
                      type="button"
                      key={item}
                      className="quick-button"
                      onClick={() => askAI(item)}
                    >
                      👤 {item}
                    </button>
                  ))}
                </div>

                <div className="chat-history">
                  {messages.length === 0 ? (
                    <div className="empty-chat">
                      <h3>🤖 Living Memory AI</h3>

                      <p>{ui.askAnything}</p>
                    </div>
                  ) : (
                    messages.map((message, index) => (
                      <div
                        key={`${message.role}-${index}`}
                        className={
                          message.role === "user"
                            ? "chat-message user-message"
                            : "chat-message ai-message"
                        }
                      >
                        <strong>
                          {message.role === "user"
                            ? `👤 ${ui.you}`
                            : "🤖 Living Memory AI"}
                        </strong>
                        {message.role === "assistant" && (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => speakAIResponse(message.content)}
                          >
                            {wt.listen}
                          </button>
                        )}
                        <p>{message.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}
          {activePage === "memories" && (
            <div className="lm-page-stack">
              {/* =================================================
            SEARCH
        ================================================= */}
              <section className="search-section">
                <h2>🔎 {ui.findMemory}</h2>

                <div className="memory-search">
                  <input
                    type="text"
                    placeholder={ui.searchPlaceholder}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                {search.trim() && (
                  <div className="search-results">
                    <h3>
                      {ui.searchResultsFor} "{search}"
                    </h3>

                    {searchResults.length === 0 ? (
                      <p className="empty">{ui.noResults}</p>
                    ) : (
                      <div className="memory-grid">
                        {searchResults.map((memory) => (
                          <article className="memory-card" key={memory.id}>
                            {memory.image_url && (
                              <AuthenticatedImage
                                src={`${API}${memory.image_url}`}
                                alt={memory.title}
                                className="memory-image"
                              />
                            )}

                            <span className="memory-type">
                              {ui[memory.memory_type] ||
                                memory.memory_type ||
                                ui.personal}
                            </span>

                            <h3>{memory.title}</h3>

                            <p>{memory.content}</p>

                            <SavedPhotoMetadata memory={memory} />

                            <div className="memory-actions">
                              <button
                                type="button"
                                className="edit-button"
                                onClick={() => startEditingMemory(memory)}
                              >
                                {ui.edit}
                              </button>

                              <button
                                type="button"
                                className="delete-button"
                                onClick={() => handleDeleteMemory(memory.id)}
                              >
                                {ui.delete}
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
              {/* =================================================
            EDIT MEMORY
        ================================================= */}
              {accountType !== "family" && editingMemoryId && (
                <section className="card">
                  <h2>{ui.editMemory}</h2>

                  <form onSubmit={handleUpdateMemory}>
                    <input
                      type="text"
                      placeholder={ui.titlePlaceholder}
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      required
                    />

                    <textarea
                      placeholder={ui.memoryPlaceholder}
                      value={editContent}
                      onChange={(event) => setEditContent(event.target.value)}
                      required
                    />

                    <select
                      value={editMemoryType}
                      onChange={(event) =>
                        setEditMemoryType(event.target.value)
                      }
                    >
                      {memoryTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    <label htmlFor="edit-profile">{wt.linkedProfile}</label>
                    <select
                      id="edit-profile"
                      value={editProfileId}
                      onChange={(event) => setEditProfileId(event.target.value)}
                    >
                      <option value="">{wt.noProfileAssigned}</option>
                      {profiles.map((profile) => (
                        <option key={profile.id} value={profile.id}>
                          {profile.name}
                        </option>
                      ))}
                    </select>

                    <div className="memory-privacy-section">
                      <h3>{wt.hideMemoryFrom}</h3>
                      <p>{wt.privacyDescription}</p>

                      {profiles.length === 0 ? (
                        <p>{wt.createProfileForPrivacy}</p>
                      ) : (
                        profiles.map((profile) => (
                          <label
                            key={profile.id}
                            className="privacy-profile-option"
                          >
                            <input
                              type="checkbox"
                              value={profile.id}
                              checked={editHiddenFromProfileIds.includes(
                                Number(profile.id),
                              )}
                              onChange={(event) => {
                                const profileId = Number(event.target.value);

                                setEditHiddenFromProfileIds((previous) =>
                                  event.target.checked
                                    ? [...new Set([...previous, profileId])]
                                    : previous.filter((id) => id !== profileId),
                                );
                              }}
                            />
                            {ui.hideFrom} {profile.name}
                          </label>
                        ))
                      )}
                    </div>

                    <div className="memory-actions">
                      <button
                        type="submit"
                        className="primary-button"
                        disabled={editLoading}
                      >
                        {editLoading ? ui.saving : ui.saveChanges}
                      </button>

                      <button
                        type="button"
                        className="secondary-button"
                        onClick={cancelEditingMemory}
                      >
                        {ui.cancel}
                      </button>
                    </div>
                  </form>

                  {memoryMessage && <p className="message">{memoryMessage}</p>}
                </section>
              )}
              {/* =================================================
            SAVE MEMORY
        ================================================= */}
              {accountType !== "family" && (
                <section id="save-memory">
                  <h2>✨ {ui.saveMemory}</h2>

                  <form onSubmit={handleSaveMemory}>
                    <input
                      type="text"
                      placeholder={ui.titlePlaceholder}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      required
                    />

                    <textarea
                      placeholder={ui.memoryPlaceholder}
                      value={content}
                      onChange={(event) => setContent(event.target.value)}
                      required
                    />

                    <VoiceRecorder
                      transcriptionLanguage={
                        languages.find((item) => item.name === language)
                          ?.code || "en"
                      }
                      buttonLabel={wt.recordMemoryButton}
                      transcriptLabel={wt.transcriptAdded}
                      onTextGenerated={(text) =>
                        setContent((previous) =>
                          previous ? `${previous} ${text}` : text,
                        )
                      }
                      onAudioRecorded={(audioBlob) => {
                        setSelectedAudio(audioBlob);

                        setMemoryMessage(ui.voiceRecorded);
                      }}
                    />

                    {selectedAudio && (
                      <p className="message">{ui.voiceReady}</p>
                    )}

                    <div className="photo-upload">
                      <label
                        htmlFor="memory-image"
                        className="photo-upload-label"
                      >
                        {ui.addPhoto}
                      </label>

                      <input
                        id="memory-image"
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                        onChange={handleImageSelect}
                      />

                      {imagePreview && (
                        <div className="image-preview">
                          <img src={imagePreview} alt="Memory preview" />

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={clearSelectedImage}
                          >
                            {ui.removePhoto}
                          </button>
                        </div>
                      )}

                      {checkingPhotoMetadata && (
                        <p className="message">Analysing photo details...</p>
                      )}

                      {photoMetadataError && (
                        <p className="message">{photoMetadataError}</p>
                      )}

                      {photoMetadata && (
                        <div className="photo-metadata">
                          <h4>📍 Photo Details</h4>

                          {photoMetadata.capture_date && (
                            <p>
                              <strong>Capture Date:</strong>{" "}
                              {photoMetadata.capture_date}
                            </p>
                          )}

                          {(photoMetadata.camera_make ||
                            photoMetadata.camera_model) && (
                            <p>
                              <strong>Camera:</strong>{" "}
                              {[
                                photoMetadata.camera_make,
                                photoMetadata.camera_model,
                              ]
                                .filter(Boolean)
                                .join(" ")}
                            </p>
                          )}

                          {photoMetadata.has_gps ? (
                            <>
                              <p>
                                <strong>Latitude:</strong>{" "}
                                {photoMetadata.latitude}
                              </p>
                              <p>
                                <strong>Longitude:</strong>{" "}
                                {photoMetadata.longitude}
                              </p>

                              <a
                                href={photoMetadata.map_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View photo location on map ↗
                              </a>
                            </>
                          ) : (
                            <p>{photoMetadata.message}</p>
                          )}

                          {!photoMetadata.has_exif && (
                            <p>No EXIF information is available.</p>
                          )}
                        </div>
                      )}
                    </div>
                    <label htmlFor="memory-profile">{wt.whoseMemory}</label>

                    <select
                      id="memory-profile"
                      value={selectedProfileId}
                      onChange={(event) =>
                        setSelectedProfileId(event.target.value)
                      }
                    >
                      <option value="">{wt.generalMemory}</option>

                      {profiles.map((profile) => (
                        <option key={profile.id} value={profile.id}>
                          {profile.name} ({profile.relationship_type})
                        </option>
                      ))}
                    </select>
                    <div className="memory-privacy-section">
                      <h3>{wt.hideMemoryFrom}</h3>
                      <p>{wt.privacyDescription}</p>

                      {profiles.map((profile) => (
                        <label
                          key={profile.id}
                          className="privacy-profile-option"
                        >
                          <input
                            type="checkbox"
                            value={profile.id}
                            checked={hiddenFromProfileIds.includes(
                              Number(profile.id),
                            )}
                            onChange={(event) => {
                              const profileId = Number(event.target.value);

                              setHiddenFromProfileIds((previous) =>
                                event.target.checked
                                  ? [...previous, profileId]
                                  : previous.filter((id) => id !== profileId),
                              );
                            }}
                          />
                          {ui.hideFrom} {profile.name}
                        </label>
                      ))}
                    </div>
                    <select
                      value={memoryType}
                      onChange={(event) => setMemoryType(event.target.value)}
                    >
                      {memoryTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={saving || uploadingImage || uploadingAudio}
                    >
                      {saving || uploadingImage || uploadingAudio
                        ? ui.saving
                        : ui.save}
                    </button>
                  </form>

                  {memoryMessage && <p className="message">{memoryMessage}</p>}
                </section>
              )}
              {/* =================================================
            MY MEMORIES
        ================================================= */}
              <section id="memories">
                <div className="section-heading">
                  <h2>💜 {ui.myMemories}</h2>

                  <button
                    type="button"
                    className="refresh-button"
                    onClick={loadMemories}
                  >
                    {ui.refresh}
                  </button>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setActiveProfileFilter(null)}
                >
                  {wt.showAllMemories}
                </button>
                <div className="memory-filters">
                  <div className="memory-filters-header">
                    <div>
                      <h3>{wt.filterMemories}</h3>
                      <p>{wt.filterDescription}</p>
                    </div>
                    <button
                      type="button"
                      className="clear-filters-button"
                      onClick={() => {
                        setMemoryTypeFilter("");
                        setDateFromFilter("");
                        setDateToFilter("");
                      }}
                    >
                      {wt.clearAll}
                    </button>
                  </div>

                  <div className="memory-filter-fields">
                    {accountType !== "family" && (
                      <div className="memory-filter-field">
                        <label htmlFor="memory-profile-filter">
                          {wt.profile}
                        </label>

                        <select
                          id="memory-profile-filter"
                          value={
                            activeProfileFilter === null
                              ? ""
                              : String(activeProfileFilter)
                          }
                          onChange={(event) => {
                            const value = event.target.value;

                            setActiveProfileFilter(
                              value === ""
                                ? null
                                : value === "unassigned"
                                  ? "unassigned"
                                  : Number(value),
                            );
                          }}
                        >
                          <option value="">{wt.allProfiles}</option>
                          <option value="unassigned">
                            {wt.unassignedMemories}
                          </option>

                          {profiles.map((profile) => (
                            <option key={profile.id} value={profile.id}>
                              {profile.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="memory-filter-field">
                      <label htmlFor="memory-type-filter">{wt.category}</label>
                      <select
                        id="memory-type-filter"
                        value={memoryTypeFilter}
                        onChange={(event) =>
                          setMemoryTypeFilter(event.target.value)
                        }
                      >
                        <option value="">{wt.allCategories}</option>
                        <option value="personal">{ui.personal}</option>
                        <option value="college">{ui.college}</option>
                        <option value="family">{ui.family}</option>
                        <option value="friends">{ui.friends}</option>
                        <option value="achievement">{ui.achievement}</option>
                        <option value="project">{ui.project}</option>
                        <option value="food">{ui.food}</option>
                        <option value="travel">{ui.travel}</option>
                        <option value="other">{ui.other}</option>
                      </select>
                    </div>

                    <div className="memory-filter-field">
                      <label htmlFor="memory-date-from">{wt.fromDate}</label>
                      <input
                        id="memory-date-from"
                        type="date"
                        value={dateFromFilter}
                        onChange={(event) =>
                          setDateFromFilter(event.target.value)
                        }
                      />
                    </div>

                    <div className="memory-filter-field">
                      <label htmlFor="memory-date-to">{wt.toDate}</label>
                      <input
                        id="memory-date-to"
                        type="date"
                        value={dateToFilter}
                        onChange={(event) =>
                          setDateToFilter(event.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
                <div className="memory-results-count">
                  {wt.showing} <strong>{visibleMemories.length}</strong>{" "}
                  {visibleMemories.length === 1 ? wt.memory : wt.memories}
                </div>
                {memories.length === 0 ? (
                  <div className="empty">
                    <h3>{ui.waiting}</h3>
                    <p>{ui.firstMemory}</p>
                  </div>
                ) : visibleMemories.length === 0 ? (
                  <div className="empty">
                    <h3>{wt.noMatchingMemories}</h3>
                    <p>{wt.changeFilters}</p>
                  </div>
                ) : (
                  <div className="memory-grid">
                    {visibleMemories.map((memory) => (
                      <article className="memory-card" key={memory.id}>
                        {memory.image_url && (
                          <AuthenticatedImage
                            src={`${API}${memory.image_url}`}
                            alt={memory.title}
                            className="memory-image"
                          />
                        )}

                        {memory.audio_url && (
                          <AuthenticatedAudio
                            controls
                            className="memory-audio"
                            src={`${API}${memory.audio_url}`}
                          />
                        )}

                        <span className="memory-type">
                          {ui[memory.memory_type] ||
                            memory.memory_type ||
                            ui.personal}
                        </span>
                        {memory.profile_id && (
                          <span className="memory-type">
                            👤{" "}
                            {profiles.find(
                              (profile) =>
                                Number(profile.id) ===
                                Number(memory.profile_id),
                            )?.name || wt.linkedProfileFallback}
                          </span>
                        )}
                        <h3>{memory.title}</h3>

                        <p>{memory.content}</p>

                        <SavedPhotoMetadata memory={memory} />

                        <div className="memory-meta">
                          <span>
                            {ui[memory.memory_type] ||
                              memory.memory_type ||
                              ui.personal}
                          </span>

                          {memory.created_at && (
                            <span>
                              {new Date(memory.created_at).toLocaleDateString(
                                languageLocales[language] || "en-US",
                              )}
                            </span>
                          )}
                        </div>

                        {accountType !== "family" && (
                          <div className="memory-actions">
                            <button
                              type="button"
                              className="edit-button"
                              onClick={() => startEditingMemory(memory)}
                            >
                              {ui.edit}
                            </button>

                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDeleteMemory(memory.id)}
                            >
                              {ui.delete}
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
          {activePage === "profiles" && (
            <div className="lm-page-stack">
              {/* =================================================
            PROFILES
        ================================================= */}
              {/* =================================================
            PROFILESF
        ================================================= */}

              <section id="profiles" className="profiles-section">
                <div className="section-heading">
                  <span className="section-label">{profileUi.label}</span>

                  <h2>{profileUi.title}</h2>

                  <p>{profileUi.description}</p>
                </div>

                <div className="profiles-grid">
                  {profiles.map((profile) => (
                    <article className="profile-card" key={profile.id}>
                      <div className="profile-avatar">👤</div>

                      <h3>{profile.name}</h3>

                      <span className="profile-relation">
                        {profile.relationship_type}
                      </span>

                      <p>
                        {profile.description ||
                          profileMoreUi.defaultDescription}
                      </p>
                      {/* FAMILY PIN MANAGEMENT */}

                      <div className="family-pin-controls">
                        <div className="family-pin-status">
                          <span>
                            {profile.pin_enabled
                              ? "🔒 Family login enabled"
                              : "Family login not configured"}
                          </span>
                        </div>

                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => {
                            setPinProfileId(
                              pinProfileId === profile.id ? null : profile.id,
                            );
                            setFamilyPin("");
                            setConfirmFamilyPin("");
                            setFamilyPinError("");
                          }}
                          disabled={familyPinSaving}
                        >
                          {profile.pin_enabled
                            ? "Change PIN"
                            : "Set Family PIN"}
                        </button>

                        {profile.pin_enabled && (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => removeFamilyPin(profile.id)}
                            disabled={familyPinSaving}
                          >
                            Remove PIN
                          </button>
                        )}

                        {pinProfileId === profile.id && (
                          <form
                            className="family-pin-form"
                            onSubmit={saveFamilyPin}
                          >
                            <h4>
                              {profile.pin_enabled
                                ? "Change Family PIN"
                                : "Create Family PIN"}
                            </h4>

                            <input
                              type="password"
                              inputMode="numeric"
                              autoComplete="new-password"
                              placeholder="Enter 6-digit PIN"
                              maxLength={6}
                              value={familyPin}
                              onChange={(event) =>
                                setFamilyPin(
                                  event.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 6),
                                )
                              }
                              required
                            />

                            <input
                              type="password"
                              inputMode="numeric"
                              autoComplete="new-password"
                              placeholder="Confirm 6-digit PIN"
                              maxLength={6}
                              value={confirmFamilyPin}
                              onChange={(event) =>
                                setConfirmFamilyPin(
                                  event.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 6),
                                )
                              }
                              required
                            />

                            {familyPinError && (
                              <p className="message" role="alert">
                                {familyPinError}
                              </p>
                            )}

                            <button
                              type="submit"
                              className="primary-button"
                              disabled={familyPinSaving}
                            >
                              {familyPinSaving ? "Saving..." : "Save PIN"}
                            </button>

                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => {
                                setPinProfileId(null);
                                setFamilyPin("");
                                setConfirmFamilyPin("");
                                setFamilyPinError("");
                              }}
                            >
                              Cancel
                            </button>
                          </form>
                        )}
                      </div>
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => generateLifeStory(profile)}
                        disabled={lifeStoryLoadingId === profile.id}
                      >
                        {lifeStoryLoadingId === profile.id
                          ? profileMoreUi.writingLifeStory
                          : profileUi.generateLifeStory}
                      </button>

                      {lifeStoryErrors[profile.id] && (
                        <p className="message">{lifeStoryErrors[profile.id]}</p>
                      )}

                      {lifeStories[profile.id] && (
                        <div className="identity-summary">
                          <h4>
                            {profileMoreUi.lifeStoryTitle.replace(
                              "{name}",
                              profile.name,
                            )}
                          </h4>

                          <p style={{ whiteSpace: "pre-wrap" }}>
                            {lifeStories[profile.id]}
                          </p>

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  lifeStories[profile.id],
                                );
                                window.alert(profileMoreUi.copySuccess);
                              } catch {
                                window.alert(profileMoreUi.copyFail);
                              }
                            }}
                          >
                            {profileMoreUi.copyLifeStory}
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => {
                          setActiveProfileFilter(profile.id);
                          setSearch("");

                          setActivePage("memories");
                        }}
                      >
                        {profileUi.viewMemories}
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        disabled={deletingProfile}
                        onClick={() => {
                          setProfileToDelete(profile);
                          setProfileDeleteError("");
                        }}
                      >
                        {deleteProfileUi.button}{" "}
                      </button>
                    </article>
                  ))}

                  <article className="profile-card add-profile-card">
                    <div className="profile-avatar">＋</div>

                    <h3>{profileMoreUi.addProfile}</h3>

                    <p>{profileMoreUi.addProfileDescription}</p>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setShowProfileForm(true);
                        setProfileMessage("");
                      }}
                    >
                      {profileMoreUi.createProfile}
                    </button>
                  </article>
                </div>

                {showProfileForm && (
                  <form className="card" onSubmit={createProfile}>
                    <h3>{profileMoreUi.createRelationshipProfile}</h3>

                    <input
                      type="text"
                      placeholder={profileMoreUi.name}
                      value={profileName}
                      onChange={(event) => setProfileName(event.target.value)}
                      required
                    />

                    <input
                      type="text"
                      placeholder={profileMoreUi.relationship}
                      value={profileRelationship}
                      onChange={(event) =>
                        setProfileRelationship(event.target.value)
                      }
                      required
                    />

                    <textarea
                      placeholder={profileMoreUi.description}
                      value={profileDescription}
                      onChange={(event) =>
                        setProfileDescription(event.target.value)
                      }
                    />

                    <div className="memory-actions">
                      <button
                        type="submit"
                        className="primary-button"
                        disabled={profileLoading}
                      >
                        {profileLoading
                          ? profileMoreUi.creating
                          : profileMoreUi.createProfile.replace("+ ", "")}
                      </button>

                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setShowProfileForm(false);
                          setProfileMessage("");
                        }}
                      >
                        {profileMoreUi.cancel}
                      </button>
                    </div>

                    {profileMessage && (
                      <p className="message">{profileMessage}</p>
                    )}
                  </form>
                )}
              </section>
            </div>
          )}
          {activePage === "timeline" && (
            <div className="lm-page-stack">
              {/* =================================================
            PERSONAL MEMORY TIMELINE
        ================================================= */}
              <section className="card">
                <h2>
                  {selectedTimelineProfile
                    ? `🕰️ ${selectedTimelineProfile.name}${timelineUi.personTitleSuffix}`
                    : timelineProfileId === "unassigned"
                      ? timelineUi.unassignedTitle
                      : timelineUi.personalTitle}
                </h2>
                <p>{timelineUi.description}</p>

                <label htmlFor="timeline-profile">{timelineUi.showFor}</label>
                <select
                  id="timeline-profile"
                  value={timelineProfileId}
                  onChange={(event) => setTimelineProfileId(event.target.value)}
                  style={{
                    display: "block",
                    width: "100%",
                    maxWidth: "420px",
                    padding: "10px 12px",
                    margin: "8px 0 18px",
                    borderRadius: "8px",
                  }}
                >
                  <option value="">{timelineUi.allProfiles}</option>
                  <option value="unassigned">
                    {timelineUi.unassignedMemories}
                  </option>
                  {profiles.map((profile) => (
                    <option key={profile.id} value={String(profile.id)}>
                      {profile.name}
                    </option>
                  ))}
                </select>

                {timelineMemories.length === 0 ? (
                  <p>
                    {timelineProfileId
                      ? timelineUi.noLinkedMemories
                      : timelineUi.noMemories}
                  </p>
                ) : (
                  <div
                    style={{
                      marginTop: "20px",
                      marginLeft: "10px",
                      paddingLeft: "20px",
                      borderLeft: "2px solid #a78bfa",
                    }}
                  >
                    {timelineMemories.map((memory) => {
                      const linkedProfile = profiles.find(
                        (profile) =>
                          String(profile.id) === String(memory.profile_id),
                      );

                      return (
                        <article
                          key={`timeline-${memory.id}`}
                          style={{
                            marginBottom: "24px",
                            position: "relative",
                          }}
                        >
                          <div
                            style={{
                              position: "absolute",
                              left: "-27px",
                              top: "5px",
                              width: "12px",
                              height: "12px",
                              borderRadius: "50%",
                              background: "#a78bfa",
                            }}
                          />

                          <small>
                            {memory.created_at
                              ? new Date(memory.created_at).toLocaleDateString(
                                  languageLocales[language] || "en-US",
                                )
                              : timelineUi.dateUnavailable}
                          </small>

                          <h3>{memory.title}</h3>
                          <p>{memory.content}</p>

                          <div className="memory-meta">
                            <span>
                              {linkedProfile?.name ||
                                timelineUi.unassignedMemory}
                            </span>
                            <span>
                              {ui[memory.memory_type] ||
                                memory.memory_type ||
                                ui.personal}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {activePage === "voice" && (
            <section className="lm-panel lm-media-page">
              <div className="lm-panel-heading">
                <div>
                  <span className="lm-eyebrow">{wt.recordedMoments}</span>
                  <h2>{wt.voiceMemoriesTitle}</h2>
                  <p>{wt.listenSavedRecordings}</p>
                </div>
                {accountType !== "family" && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setActivePage("memories")}
                  >
                    {wt.recordMemory}
                  </button>
                )}
              </div>
              {memories.filter((memory) => memory.audio_url).length === 0 ? (
                <div className="lm-empty">
                  <span>♫</span>
                  <h4>{wt.noVoiceMemories}</h4>
                  <p>{wt.useVoiceRecorder}</p>
                  {accountType !== "family" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setActivePage("memories")}
                    >
                      {wt.goToAddMemory}
                    </button>
                  )}
                </div>
              ) : (
                <div className="lm-media-list">
                  {memories
                    .filter((memory) => memory.audio_url)
                    .map((memory) => (
                      <article className="lm-media-row" key={memory.id}>
                        <span className="lm-media-icon">♫</span>
                        <div className="lm-media-details">
                          <strong>{memory.title}</strong>
                          <small>
                            {ui[memory.memory_type] ||
                              memory.memory_type ||
                              ui.personal}
                            {memory.created_at
                              ? ` · ${new Date(memory.created_at).toLocaleDateString(languageLocales[language] || "en-US")}`
                              : ""}
                          </small>
                          <AuthenticatedAudio
                            controls
                            preload="none"
                            src={`${API}${memory.audio_url}`}
                          />
                        </div>
                        <button
                          type="button"
                          className="lm-text-button"
                          onClick={() => {
                            setSearch(memory.title || "");
                            setActivePage("memories");
                          }}
                        >
                          {wt.viewMemory}
                        </button>
                      </article>
                    ))}
                </div>
              )}
            </section>
          )}

          {activePage === "photos" && (
            <section className="lm-panel lm-media-page">
              <div className="lm-panel-heading">
                <div>
                  <span className="lm-eyebrow">{wt.visualStory}</span>
                  <h2>{wt.photoMemoriesTitle}</h2>
                  <p>{wt.browsePhotos}</p>
                </div>
                {accountType !== "family" && (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setActivePage("memories")}
                  >
                    {wt.addPhoto}
                  </button>
                )}
              </div>
              {memories.filter((memory) => memory.image_url).length === 0 ? (
                <div className="lm-empty">
                  <span>▧</span>
                  <h4>{wt.noPhotoMemories}</h4>
                  <p>{wt.addPhotoToGallery}</p>
                  {accountType !== "family" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setActivePage("memories")}
                    >
                      {wt.goToAddMemory}
                    </button>
                  )}
                </div>
              ) : (
                <div className="lm-photo-grid">
                  {memories
                    .filter((memory) => memory.image_url)
                    .map((memory) => (
                      <article className="lm-photo-card" key={memory.id}>
                        <AuthenticatedImage
                          src={`${API}${memory.image_url}`}
                          alt={memory.title || wt.savedMemory}
                        />
                        <div className="lm-photo-caption">
                          <strong>{memory.title}</strong>
                          <small>
                            {memory.created_at
                              ? new Date(memory.created_at).toLocaleDateString(
                                  languageLocales[language] || "en-US",
                                )
                              : wt.savedMemory}
                          </small>
                          <SavedPhotoMetadata memory={memory} />
                          <button
                            type="button"
                            className="lm-text-button"
                            onClick={() => {
                              setSearch(memory.title || "");
                              setActivePage("memories");
                            }}
                          >
                            {wt.viewMemory}
                          </button>
                        </div>
                      </article>
                    ))}
                </div>
              )}
            </section>
          )}

          {activePage === "settings" && (
            <section className="lm-panel lm-settings-page">
              <span className="lm-eyebrow">
                {wt.preferencesTitle.toUpperCase()}
              </span>
              <h2>{wt.settings}</h2>
              <p>{wt.settingsDescription}</p>
              <div className="lm-setting-row">
                <div>
                  <strong>{wt.displayLanguage}</strong>
                  <small>{wt.chooseLanguage}</small>
                </div>
                <select
                  value={language}
                  onChange={handleLanguageChange}
                  aria-label={wt.displayLanguage}
                >
                  {languages.map((item) => (
                    <option key={item.code} value={item.name}>
                      {item.native}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lm-setting-row">
                <div>
                  <strong>{wt.signedInAccount}</strong>
                  <small>{wt.currentAccount}</small>
                </div>
                <span>{authEmail || ui.currentAccountFallback}</span>
              </div>
              <div className="lm-setting-row">
                <div>
                  <strong>{wt.accountId}</strong>
                  <small>{wt.accountIdDescription}</small>
                </div>
                <span>{userId ?? "—"}</span>
              </div>
              <div className="lm-settings-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setActivePage("dashboard")}
                >
                  {wt.backToDashboard}
                </button>
                <button
                  type="button"
                  className="logout-button"
                  onClick={handleLogout}
                >
                  {ui.logout}
                </button>
              </div>
            </section>
          )}
        </main>

        {/* =================================================
          DELETE PROFILE CONFIRMATION
      ================================================= */}

        {profileToDelete && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              background: "rgba(0, 0, 0, 0.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
          >
            <div
              className="card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-profile-title"
              style={{
                width: "100%",
                maxWidth: "450px",
                padding: "25px",
                background: "white",
                color: "#222",
                borderRadius: "16px",
              }}
            >
              <h2 id="delete-profile-title">
                {deleteProfileUi.title(profileToDelete.name)}
              </h2>

              <p>{deleteProfileUi.description}</p>

              {profileDeleteError && (
                <p className="message" role="alert">
                  {profileDeleteError}
                </p>
              )}

              <button
                type="button"
                className="secondary-button"
                style={{ width: "100%", marginBottom: "12px" }}
                disabled={deletingProfile}
                onClick={() => confirmDeleteProfile(false)}
              >
                {deleteProfileUi.keep}
              </button>

              <button
                type="button"
                className="secondary-button"
                style={{
                  width: "100%",
                  marginBottom: "12px",
                  color: "#dc2626",
                }}
                disabled={deletingProfile}
                onClick={() => confirmDeleteProfile(true)}
              >
                {deleteProfileUi.deleteAll}
              </button>

              <button
                type="button"
                className="secondary-button"
                style={{ width: "100%" }}
                disabled={deletingProfile}
                onClick={() => {
                  setProfileToDelete(null);
                  setProfileDeleteError("");
                }}
              >
                {deleteProfileUi.cancel}
              </button>

              {deletingProfile && <p>{deleteProfileUi.deleting}</p>}
            </div>
          </div>
        )}

        {/* =================================================
          FOOTER
      ================================================= */}
        <footer>
          <h2>🧠 Living Memory AI</h2>

          <p>{ui.memoriesLive}</p>

          <p>{ui.footerCopy}</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
