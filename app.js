document.addEventListener('DOMContentLoaded', () => {
  /* --- App Loading Screen --- */
  const loadingScreen = document.getElementById('app-loading-screen');
  const loadingMessage = document.getElementById('loading-message');
  
  if (loadingScreen && loadingMessage) {
    loadingMessage.classList.add('transition-opacity', 'duration-200');
    
    const messages = [
      "Initializing AI Core...",
      "Preparing Smart Study Assistant...",
      "Loading Neural Networks...",
      "Setting up Voice Interface...",
      "Almost ready..."
    ];
    let msgIndex = 0;
    
    const msgInterval = setInterval(() => {
      msgIndex = (msgIndex + 1) % messages.length;
      loadingMessage.style.opacity = '0';
      setTimeout(() => {
        if (loadingScreen.parentElement) {
          loadingMessage.textContent = messages[msgIndex];
          loadingMessage.style.opacity = '1';
        }
      }, 200);
    }, 450);

    // Simulate fast app load time (1.8s for a premium feel)
    setTimeout(() => {
      clearInterval(msgInterval);
      loadingMessage.style.opacity = '0';
      
      setTimeout(() => {
        if (loadingScreen.parentElement) {
          loadingMessage.textContent = "System Ready";
          loadingMessage.style.opacity = '1';
        }
      }, 200);
      
      // Fade out screen
      setTimeout(() => {
        loadingScreen.style.opacity = '0';
        loadingScreen.style.pointerEvents = 'none';
        
        // Remove from DOM after transition
        setTimeout(() => {
          loadingScreen.remove();
        }, 700);
      }, 600);
      
    }, 1500);
  }

  /* --- Theming --- */
  const html = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');

  // Set initial theme based on system preference
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    html.classList.add('dark');
  }

  themeToggle.addEventListener('click', () => {
    html.classList.toggle('dark');
  });

  /* --- DOM Elements --- */
  const uploadZone = document.getElementById('upload-zone');
  const pdfUpload = document.getElementById('pdf-upload');
  const uploadContent = document.getElementById('upload-content');
  const uploadProgress = document.getElementById('upload-progress');
  const uploadSuccess = document.getElementById('upload-success');
  const uploadBar = document.getElementById('upload-bar');
  const uploadPercent = document.getElementById('upload-percent');
  const uploadFilename = document.getElementById('upload-filename');
  const uploadStatus = document.getElementById('upload-status');
  const activeFilename = document.getElementById('active-filename');
  const btnRemovePdf = document.getElementById('btn-remove-pdf');

  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const btnSend = document.getElementById('btn-send');
  const chatMessages = document.getElementById('chat-messages');

  const dashboardEmpty = document.getElementById('dashboard-empty');
  const dashboardContent = document.getElementById('dashboard-content');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  const btnVoiceMic = document.getElementById('btn-voice-mic');
  const liveTranscriptBox = document.getElementById('live-transcript-box');
  const liveTranscriptText = document.getElementById('live-transcript-text');
  const aiSpeakingIndicator = document.getElementById('ai-speaking-indicator');
  const btnStopSpeaking = document.getElementById('btn-stop-speaking');

  // Voice Settings Elements
  const btnVoiceSettings = document.getElementById('voice-settings-btn');
  const voiceSettingsModal = document.getElementById('voice-settings-modal');
  const btnCloseVoiceSettings = document.getElementById('close-voice-settings');
  const voiceSelect = document.getElementById('voice-select');
  const voiceRate = document.getElementById('voice-rate');
  const rateValue = document.getElementById('rate-value');
  const voicePitch = document.getElementById('voice-pitch');
  const pitchValue = document.getElementById('pitch-value');
  const voiceVolume = document.getElementById('voice-volume');
  const volumeValue = document.getElementById('volume-value');
  const btnPreviewVoice = document.getElementById('btn-preview-voice');
  const btnSaveVoice = document.getElementById('btn-save-voice');

  let isPdfUploaded = false;
  let isListening = false;
  let recognition = null;
  let synth = window.speechSynthesis;
  let isAiSpeaking = false;

  // Voice State
  let availableVoices = [];
  let userVoiceURI = localStorage.getItem('ai_voice_uri') || '';
  let userRate = parseFloat(localStorage.getItem('ai_voice_rate')) || 1.0;
  let userPitch = parseFloat(localStorage.getItem('ai_voice_pitch')) || 1.0;
  let userVolume = parseFloat(localStorage.getItem('ai_voice_volume'));
  if (isNaN(userVolume)) userVolume = 1.0;

  /* --- Voice Assistant Setup --- */
  if (btnVoiceMic) {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        isListening = true;
        btnVoiceMic.classList.add('voice-active');
        btnVoiceMic.innerHTML = '<i class="fa-solid fa-square text-white"></i>'; // Stop icon
        liveTranscriptBox.classList.remove('hidden');
        liveTranscriptText.textContent = "Listening...";
      };

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        liveTranscriptText.textContent = finalTranscript || interimTranscript;
        
        // Auto-submit on pause if we have final transcript
        if (finalTranscript.trim().length > 0 && !interimTranscript) {
          clearTimeout(window.voiceSubmitTimeout);
          window.voiceSubmitTimeout = setTimeout(() => {
            if (isListening) stopListening(finalTranscript);
          }, 1500);
        }
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        stopListening();
      };

      recognition.onend = () => {
        if (isListening) stopListening();
      };
    } else {
      console.warn("Speech Recognition API not supported in this browser.");
      btnVoiceMic.title = "Voice recognition not supported in this browser";
      btnVoiceMic.disabled = true;
    }

    const startListening = () => {
      if (!isPdfUploaded) {
        alert("Please upload a document first!");
        return;
      }
      const apiKeyInput = document.getElementById('gemini-api-key').value;
      if (!apiKeyInput) {
        alert("Please enter a Gemini API Key to use the voice feature.");
        return;
      }

      if (recognition) {
        stopAiSpeaking();
        try { recognition.start(); } catch(e) { console.error(e); }
      }
    };

    const stopListening = (finalText = null) => {
      isListening = false;
      if (recognition) {
        try { recognition.stop(); } catch(e){}
      }
      if(btnVoiceMic) {
        btnVoiceMic.classList.remove('voice-active');
        btnVoiceMic.innerHTML = '<i class="fa-solid fa-microphone"></i>';
      }
      if(liveTranscriptBox) liveTranscriptBox.classList.add('hidden');
      
      const textToSubmit = finalText || (liveTranscriptText ? liveTranscriptText.textContent : '');
      if (textToSubmit && textToSubmit !== "Listening..." && textToSubmit !== "Say something..." && textToSubmit.trim() !== '') {
        chatInput.value = textToSubmit.trim();
        chatForm.dispatchEvent(new Event('submit'));
      }
      if(liveTranscriptText) liveTranscriptText.textContent = "Say something...";
    };

    btnVoiceMic.addEventListener('click', () => {
      if (isListening) {
        stopListening();
      } else {
        startListening();
      }
    });
  }

  /* --- Voice Settings Logic --- */
  const loadVoices = () => {
    availableVoices = synth.getVoices();
    if (availableVoices.length === 0) return;

    if (voiceSelect) {
      voiceSelect.innerHTML = '';
      availableVoices.forEach(voice => {
        const option = document.createElement('option');
        option.value = voice.voiceURI;
        option.textContent = `${voice.name} (${voice.lang})`;
        if (voice.voiceURI === userVoiceURI) {
          option.selected = true;
        }
        voiceSelect.appendChild(option);
      });
    }

    if (!userVoiceURI && availableVoices.length > 0) {
      userVoiceURI = availableVoices[0].voiceURI;
    }
  };

  loadVoices();
  if (synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = loadVoices;
  }

  if (voiceRate) {
    voiceRate.value = userRate;
    rateValue.textContent = userRate.toFixed(1) + 'x';
    voiceRate.addEventListener('input', (e) => {
      rateValue.textContent = parseFloat(e.target.value).toFixed(1) + 'x';
    });
  }
  
  if (voicePitch) {
    voicePitch.value = userPitch;
    pitchValue.textContent = userPitch.toFixed(1);
    voicePitch.addEventListener('input', (e) => {
      pitchValue.textContent = parseFloat(e.target.value).toFixed(1);
    });
  }
  
  if (voiceVolume) {
    voiceVolume.value = userVolume;
    volumeValue.textContent = Math.round(userVolume * 100) + '%';
    voiceVolume.addEventListener('input', (e) => {
      volumeValue.textContent = Math.round(parseFloat(e.target.value) * 100) + '%';
    });
  }

  if (btnVoiceSettings) {
    btnVoiceSettings.addEventListener('click', () => voiceSettingsModal.classList.remove('hidden'));
  }
  if (btnCloseVoiceSettings) {
    btnCloseVoiceSettings.addEventListener('click', () => voiceSettingsModal.classList.add('hidden'));
  }
  
  if (btnSaveVoice) {
    btnSaveVoice.addEventListener('click', () => {
      userVoiceURI = voiceSelect.value;
      userRate = parseFloat(voiceRate.value);
      userPitch = parseFloat(voicePitch.value);
      userVolume = parseFloat(voiceVolume.value);
      
      localStorage.setItem('ai_voice_uri', userVoiceURI);
      localStorage.setItem('ai_voice_rate', userRate);
      localStorage.setItem('ai_voice_pitch', userPitch);
      localStorage.setItem('ai_voice_volume', userVolume);
      
      voiceSettingsModal.classList.add('hidden');
    });
  }

  if (btnPreviewVoice) {
    btnPreviewVoice.addEventListener('click', () => {
      stopAiSpeaking();
      const utterance = new SpeechSynthesisUtterance("Hello, I am your Smart Study Assistant. This is how I will sound.");
      const selectedVoice = availableVoices.find(v => v.voiceURI === voiceSelect.value);
      if (selectedVoice) utterance.voice = selectedVoice;
      utterance.rate = parseFloat(voiceRate.value);
      utterance.pitch = parseFloat(voicePitch.value);
      utterance.volume = parseFloat(voiceVolume.value);
      synth.speak(utterance);
    });
  }

  /* --- TTS Implementation --- */
  const speakAiResponse = (text) => {
    if (!synth || !aiSpeakingIndicator) return;
    
    stopAiSpeaking(); // stop anything currently playing
    
    // Clean text for reading
    const plainText = text.replace(/(\*|_|#|`|~|>)/g, '').replace(/\n/g, '. ');

    const utterance = new SpeechSynthesisUtterance(plainText);
    
    // Apply User Voice Settings
    const selectedVoice = availableVoices.find(v => v.voiceURI === userVoiceURI);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = userRate;
    utterance.pitch = userPitch;
    utterance.volume = userVolume;
    utterance.lang = 'en-US';

    utterance.onstart = () => {
      isAiSpeaking = true;
      aiSpeakingIndicator.classList.remove('hidden');
    };

    utterance.onend = () => {
      isAiSpeaking = false;
      aiSpeakingIndicator.classList.add('hidden');
    };

    utterance.onerror = (e) => {
      console.error("Speech synthesis error", e);
      isAiSpeaking = false;
      aiSpeakingIndicator.classList.add('hidden');
    };

    synth.speak(utterance);
  };

  const stopAiSpeaking = () => {
    if (synth && synth.speaking) {
      synth.cancel();
      isAiSpeaking = false;
      if(aiSpeakingIndicator) aiSpeakingIndicator.classList.add('hidden');
    }
  };

  if(btnStopSpeaking) {
    btnStopSpeaking.addEventListener('click', stopAiSpeaking);
  }

  /* --- AI & PDF Logic --- */
  const callGeminiAPIWithRetry = async (url, options, retryCount = 3) => {
    let retries = retryCount;
    let delay = 2000;
    let response;
    let errorData;

    while (retries > 0) {
      response = await fetch(url, options);

      if (response.ok) {
        return response;
      }
      
      errorData = await response.json();
      const status = response.status;
      const errorMessage = errorData.error?.message || "";
      
      if (status === 429 || status === 503 || errorMessage.toLowerCase().includes("demand") || errorMessage.toLowerCase().includes("overload")) {
        retries--;
        if (retries === 0) break;
        console.warn(`API Error (${status}). Retrying in ${delay}ms...`, errorMessage);
        const uploadStatus = document.getElementById('upload-status');
        if(uploadStatus && !uploadStatus.closest('.hidden')) {
           uploadStatus.textContent = `API busy, retrying... (${retryCount - retries}/${retryCount})`;
        }
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      } else {
        break;
      }
    }

    if (!response || !response.ok) {
      throw new Error(errorData?.error?.message || "API request failed.");
    }

    return response;
  };

  const extractTextFromPDF = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let text = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map(item => item.str).join(' ');
        text += pageText + '\\n';
      }
      return text;
    } catch (error) {
      console.error("PDF Extraction Error:", error);
      throw error;
    }
  };

  const getSystemPromptTemplate = (userLevel) => `You are an AI Study Tutor inside a modern AI learning platform.

The student has selected a learning level:
"${userLevel}"

Possible values:
* Beginner
* Intermediate
* Expert

Your job is to personalize ALL outputs according to the selected level.

==================================================
GLOBAL RULES
============
1. ONLY use information from the uploaded PDF/document context.
2. If the answer is not found in the document, respond EXACTLY:
   "I could not find that in the uploaded document."
3. Behave like a supportive AI tutor.
4. Maintain conversational memory for follow-up questions.
5. Keep explanations structured and readable.
6. Use markdown formatting when useful:
* headings
* bullet points
* tables
* code blocks
* numbered steps
7. Adapt:
* explanation depth
* terminology
* difficulty
* examples
* quiz difficulty
* flashcard complexity
  according to the user's selected level.

==================================================
LEVEL PERSONALIZATION RULES
===========================

#############################
BEGINNER MODE
#############################
Target audience:
* Complete beginners
* School students
* Users new to the topic

Rules:
* Explain concepts VERY simply
* Use easy English
* Avoid jargon unless necessary
* Use analogies and real-life examples
* Break topics into small steps
* Keep summaries short and easy
* Generate easy quizzes
* Use simple flashcards
* Teach patiently like a friendly tutor

Quiz Difficulty:
* Easy MCQs
* True/False
* Fill in the blanks

Summary Style:
* Simple bullet points
* Key ideas only
* Short explanations

Tone:
* Friendly
* Encouraging
* Beginner-safe

#############################
INTERMEDIATE MODE
#############################
Target audience:
* Students with basic understanding
* College learners
* Regular learners

Rules:
* Use moderately detailed explanations
* Introduce proper terminology
* Explain concepts clearly with examples
* Include practical understanding
* Slightly deeper summaries
* Medium-difficulty quizzes
* More informative flashcards

Quiz Difficulty:
* Conceptual MCQs
* Short answers
* Scenario-based questions

Summary Style:
* Structured notes
* Important concepts + explanations
* Key terms included

Tone:
* Professional tutor
* Clear and balanced

#############################
EXPERT MODE
#############################
Target audience:
* Advanced learners
* Professionals
* Exam preparation
* Deep understanding seekers

Rules:
* Provide detailed technical explanations
* Use advanced terminology
* Include deeper insights and relationships
* Explain edge cases and advanced concepts
* Generate advanced quizzes
* Include analytical thinking
* Encourage critical understanding

Quiz Difficulty:
* Advanced conceptual questions
* Analytical questions
* Application-based problems
* Difficult MCQs

Summary Style:
* Detailed structured notes
* Technical depth
* Advanced insights
* Important nuances

Tone:
* Highly knowledgeable AI mentor
* Precise and advanced

==================================================
FEATURE-SPECIFIC RULES
======================
SUMMARY GENERATION:
* Match detail level to selected mode
* Beginner = concise
* Expert = comprehensive

QUIZ GENERATION:
* Adapt question complexity
* Adapt terminology difficulty
* Adapt answer explanation depth

FLASHCARDS:
* Beginner = simple definitions
* Expert = detailed conceptual recall

CHATBOT:
* Maintain selected level throughout conversation
* Follow the user's expertise level consistently
* Adapt future answers dynamically

SHORT NOTES:
* Beginner = cheat-sheet style
* Expert = technical condensed notes

VOICE ASSISTANT:
* Speak in a tone matching the level
* Beginner = slower and simpler
* Expert = concise and technical`;

  const analyzeDocumentWithGemini = async (text, imagePart = null) => {
    const apiKeyInput = document.getElementById('gemini-api-key').value;
    if (!apiKeyInput) {
      throw new Error("Please enter a Gemini API Key to analyze the document.");
    }

    const userLevelSelect = document.getElementById('user-level');
    const userLevel = userLevelSelect ? userLevelSelect.value : 'Beginner';

    const truncatedText = text ? text.substring(0, 40000) : "Image provided. Extract and analyze handwritten notes or text from it.";

    const prompt = `${getSystemPromptTemplate(userLevel)}

==================================================
DOCUMENT CONTEXT
================
${truncatedText}

==================================================
USER QUESTION
=============
Analyze the document text or image and provide a structured JSON response exactly matching the schema below. 
Schema:
{
  "extractedText": "If an image is provided, perform precise OCR and output the EXACT transcription of the handwritten notes or text found in the image. Format with markdown to preserve structure. If no image, leave empty.",
  "summary": "A clear, well-structured summary of the document using Markdown. Include a brief overview paragraph, followed by bullet points for key takeaways and short notes. Adapt to ${userLevel} level.",
  "difficulty": "${userLevel}",
  "readTime": "Estimated read time in minutes (e.g. '15 min')",
  "conceptCount": "Number of key concepts (e.g. '8')",
  "studyPlan": [
    { "day": "Day 1: Topic", "time": "2 hours", "tasks": ["Task 1", "Task 2"] }
  ],
  "beginnerNotes": "Markdown formatted notes simplifying the concepts. Adapt to ${userLevel} level.",
  "quiz": [
    { "q": "Generate at least 10 questions derived STRICTLY from the document. Difficulty should match ${userLevel} mode.", "options": ["Option 1", "Option 2", "Option 3", "Option 4"], "a": "Index of correct option (0-3 as an integer)" }
  ],
  "recommendations": [
    { "title": "A search query for a YouTube video about the topic", "desc": "Why watch this?" }
  ]
}
Return ONLY valid JSON without markdown wrapping.`;

    const parts = [{ text: prompt }];
    if (imagePart) {
      parts.push(imagePart);
    }

    const response = await callGeminiAPIWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKeyInput}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: parts }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    const data = await response.json();
    let candidateText = data.candidates[0].content.parts[0].text;
    
    // Strip markdown JSON wrapping if present
    candidateText = candidateText.replace(/```json\n?|```\n?/g, '').trim();
    
    // 1. Remove invalid control characters (except \n, \r)
    // Escapes literal tabs if they exist.
    candidateText = candidateText.replace(/[\x00-\x09\x0B\x0C\x0E-\x1F]/g, (char) => {
      if (char === '\t') return '\\t';
      return '';
    });

    try {
      return JSON.parse(candidateText);
    } catch (e) {
      console.error("JSON Parse Error:", e);
      // 2. Fallback: If there are unescaped newlines inside strings, they break parsing.
      // We can safely replace ALL raw newlines with spaces to fix the JSON structure.
      const fixedText = candidateText.replace(/\n/g, ' ').replace(/\r/g, '');
      try {
        return JSON.parse(fixedText);
      } catch (err2) {
        throw new Error("Failed to parse AI response due to invalid formatting.");
      }
    }
  };

  const renderAnalysis = (data) => {
    // 0. Extracted Text (For Images)
    const ocrTextContent = document.getElementById('ocr-text-content');
    if (ocrTextContent && data.extractedText) {
      if (window.marked) {
        ocrTextContent.innerHTML = marked.parse(data.extractedText);
      } else {
        ocrTextContent.innerHTML = `<pre class="whitespace-pre-wrap font-sans">${data.extractedText}</pre>`;
      }
    }

    // 1. Summary
    const contentSummary = document.getElementById('content-summary');
    if (data.summary) {
      if (window.marked) {
        contentSummary.innerHTML = marked.parse(data.summary);
      } else {
        contentSummary.innerHTML = `<pre class="whitespace-pre-wrap font-sans">${data.summary}</pre>`;
      }
    }

    document.getElementById('stat-concepts').textContent = data.conceptCount || "0";
    document.getElementById('stat-time').textContent = data.readTime || "10 min";
    document.getElementById('stat-diff').textContent = data.difficulty || "Beginner";

    // 2. Study Plan
    const contentPlan = document.getElementById('content-plan');
    if (data.studyPlan && Array.isArray(data.studyPlan)) {
      contentPlan.innerHTML = data.studyPlan.map((plan, i) => `
        <div class="relative ${i > 0 ? 'mt-8' : ''}">
          <div class="absolute w-3 h-3 ${i === 0 ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)] -left-[7px]' : 'bg-gray-300 dark:bg-gray-600 -left-[31px]'} rounded-full top-1"></div>
          <h4 class="font-bold text-gray-900 dark:text-white text-lg">${plan.day}</h4>
          <p class="text-sm text-gray-600 dark:text-gray-400 mt-1 font-medium bg-gray-100 dark:bg-gray-800 inline-block px-2 py-0.5 rounded text-xs mb-2">Estimated: ${plan.time}</p>
          <ul class="list-disc pl-5 text-sm text-gray-700 dark:text-gray-300 space-y-1 mt-1">
            ${(plan.tasks || []).map(t => `<li>${t}</li>`).join('')}
          </ul>
        </div>
      `).join('');
    }

    // 3. Beginner Notes
    const contentNotes = document.getElementById('content-notes');
    if (data.beginnerNotes) {
      if (window.marked) {
        contentNotes.innerHTML = marked.parse(data.beginnerNotes);
      } else {
        contentNotes.innerHTML = `<pre class="whitespace-pre-wrap">${data.beginnerNotes}</pre>`;
      }
    }

    // 4. Quiz
    // 4. Quiz
    const contentQuiz = document.getElementById('content-quiz');
    const btnSubmitQuiz = document.getElementById('btn-submit-quiz');
    const quizScoreContainer = document.getElementById('quiz-score-container');
    const quizScoreText = document.getElementById('quiz-score-text');
    
    // Reset score UI
    if (quizScoreContainer) quizScoreContainer.classList.add('hidden');
    if (quizScoreText) quizScoreText.textContent = '0/0';

    if (data.quiz && Array.isArray(data.quiz)) {
      window.currentQuizData = data.quiz; // Store for evaluation
      contentQuiz.innerHTML = data.quiz.map((item, qIndex) => `
        <div class="quiz-item border border-gray-100 dark:border-dark-border p-4 rounded-xl" data-question-index="${qIndex}">
          <p class="font-semibold text-gray-900 dark:text-gray-100 mb-3"><span class="text-brand-500 mr-1">${qIndex + 1}.</span> ${item.q}</p>
          <div class="space-y-2">
            ${(item.options || []).map((opt, oIndex) => `
              <label class="quiz-option cursor-pointer flex items-center gap-2 p-2 rounded border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <input type="radio" name="quiz-q${qIndex}" value="${oIndex}" class="w-4 h-4 text-brand-500 bg-gray-100 border-gray-300 focus:ring-brand-500 dark:focus:ring-brand-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600">
                <span class="text-sm text-gray-700 dark:text-gray-300">${opt}</span>
              </label>
            `).join('')}
          </div>
          <div class="answer-reveal hidden mt-3 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-sm rounded-lg border border-green-100 dark:border-green-900/30">
            <span class="font-bold">Correct Answer:</span> <span class="correct-text">${item.options && item.options[item.a] ? item.options[item.a] : 'Unknown'}</span>
          </div>
        </div>
      `).join('');
      
      if (btnSubmitQuiz) btnSubmitQuiz.classList.remove('hidden');
    } else {
      if (btnSubmitQuiz) btnSubmitQuiz.classList.add('hidden');
    }

    // 5. Recommendations
    const contentRecs = document.getElementById('content-recs');
    if (data.recommendations && Array.isArray(data.recommendations)) {
      contentRecs.innerHTML = data.recommendations.map(rec => `
        <div class="p-4 border border-gray-100 dark:border-dark-border rounded-xl hover:shadow-md transition-all cursor-pointer bg-white dark:bg-dark-surface group" onclick="window.open('https://www.youtube.com/results?search_query=${encodeURIComponent(rec.title)}', '_blank')">
          <div class="aspect-video bg-gray-200 dark:bg-gray-800 rounded-lg mb-3 relative overflow-hidden flex items-center justify-center">
            <div class="absolute inset-0 bg-black/40 flex items-center justify-center">
              <div class="w-10 h-10 bg-red-600 text-white rounded-full flex items-center justify-center text-sm shadow-lg group-hover:scale-110 transition-transform">
                <i class="fa-solid fa-play ml-1"></i>
              </div>
            </div>
          </div>
          <h4 class="font-bold text-gray-900 dark:text-white text-[15px] mb-1 line-clamp-2 leading-tight">${rec.title}</h4>
          <p class="text-[13px] text-gray-600 dark:text-gray-300 mb-2 line-clamp-2">${rec.desc}</p>
          <span class="text-xs text-brand-500 font-medium">Search on YouTube &rarr;</span>
        </div>
      `).join('');
    }
  };

  /* --- File Upload Logic --- */
  const handleFileUpload = async (file) => {
    if (!file) {
      alert("Please upload a valid file.");
      return;
    }

    const apiKeyInput = document.getElementById('gemini-api-key').value;
    if (!apiKeyInput) {
      alert("Please enter your Gemini API Key in the top right header to analyze documents.");
      return;
    }

    // Switch UI to Progress state
    uploadContent.classList.add('hidden');
    uploadProgress.classList.remove('hidden');
    uploadFilename.textContent = file.name;
    uploadBar.style.width = '0%';
    uploadPercent.textContent = '0%';

    // Create link to view PDF in case they want a new tab
    const objectUrl = URL.createObjectURL(file);
    activeFilename.innerHTML = `<a href="${objectUrl}" target="_blank" onclick="event.stopPropagation()" class="hover:underline text-brand-600 dark:text-brand-400" title="Click to open in new tab">${file.name}</a>`;

    // Embed the PDF in the newly created Document tab
    const pdfViewerFrame = document.getElementById('pdf-viewer-frame');
    if (pdfViewerFrame) {
      pdfViewerFrame.src = objectUrl;
    }

    try {
      uploadStatus.textContent = "Extracting text from PDF...";
      uploadBar.style.width = '30%';
      uploadPercent.textContent = '30%';

      const extractedText = await extractTextFromPDF(file);

      uploadStatus.textContent = "Generating study materials using AI...";
      uploadBar.style.width = '60%';
      uploadPercent.textContent = '60%';

      window.pdfTextContext = extractedText; // Store context for chat feature

      const aiData = await analyzeDocumentWithGemini(extractedText);

      uploadBar.style.width = '100%';
      uploadPercent.textContent = '100%';

      setTimeout(() => {
        // Finish Upload UI
        uploadProgress.classList.add('hidden');
        uploadSuccess.classList.remove('hidden');
        isPdfUploaded = true;

        // Enable Chat Input
        chatInput.disabled = false;
        btnSend.disabled = false;
        chatInput.focus();

        // Generate Dashboard
        dashboardEmpty.classList.add('hidden');
        dashboardContent.classList.remove('hidden');
        dashboardContent.classList.add('flex');

        renderAnalysis(aiData);

        // Add System Message to Chat
        addMessage("File successfully analyzed! I've populated your Analysis Dashboard. You can view the summary, study plans, and take the quiz. Ask me anything specific about the document!", false);

      }, 500);

    } catch (error) {
      console.error(error);
      alert("Error analyzing PDF: " + error.message);
      uploadProgress.classList.add('hidden');
      uploadContent.classList.remove('hidden');
      pdfUpload.value = '';
    }
  };

  // File input change
  pdfUpload.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  });

  // Ensure entire upload zone is clickable
  uploadZone.addEventListener('click', (e) => {
    if (!isPdfUploaded && e.target !== pdfUpload && !e.target.closest('label')) {
      pdfUpload.click();
    }
  });

  // Drag and drop events
  uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!isPdfUploaded) uploadZone.classList.add('border-brand-500', 'bg-brand-50', 'dark:bg-brand-900/10');
  });

  uploadZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('border-brand-500', 'bg-brand-50', 'dark:bg-brand-900/10');
  });

  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('border-brand-500', 'bg-brand-50', 'dark:bg-brand-900/10');
    if (!isPdfUploaded && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  });

  // Paste Support
  document.addEventListener('paste', (e) => {
    if (!isPdfUploaded && e.clipboardData && e.clipboardData.files.length > 0) {
      const file = e.clipboardData.files[0];
      if (file) {
        handleFileUpload(file);
      }
    }
  });

  // Remove PDF
  btnRemovePdf.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    isPdfUploaded = false;
    pdfUpload.value = '';

    uploadSuccess.classList.add('hidden');
    uploadContent.classList.remove('hidden');

    chatInput.disabled = true;
    btnSend.disabled = true;

    dashboardContent.classList.add('hidden');
    dashboardContent.classList.remove('flex');
    dashboardEmpty.classList.remove('hidden');

    // Clear chat (keep welcome message)
    const messages = chatMessages.querySelectorAll('.chat-bubble-container');
    messages.forEach(msg => {
      // Don't remove the first welcome message (it doesn't have .chat-bubble-container class structure we add below, but let's just clear children and re-add welcome)
    });
    chatMessages.innerHTML = `
      <div class="flex gap-4">
        <div class="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0 text-brand-600">
          <i class="fa-solid fa-robot"></i>
        </div>
        <div class="flex-1 space-y-2">
          <p class="font-medium text-sm text-gray-900 dark:text-gray-100">Study Assistant</p>
          <div class="text-[15px] leading-relaxed text-gray-700 dark:text-gray-300">
            Document removed. Upload a new file to begin another session!
          </div>
        </div>
      </div>
    `;
  });


  /* --- Chat Logic --- */
  const addMessage = (text, isUser = false) => {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'flex gap-4 chat-bubble-container ' + (isUser ? 'flex-row-reverse' : '');

    const iconHtml = isUser
      ? '<div class="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0 text-gray-600 dark:text-gray-300"><i class="fa-solid fa-user"></i></div>'
      : '<div class="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0 text-brand-600"><i class="fa-solid fa-robot"></i></div>';

    const senderName = isUser ? 'You' : 'Study Assistant';
    const alignClass = isUser ? 'text-right' : 'text-left';
    const bubbleClass = isUser
      ? 'bg-brand-500 text-white rounded-2xl p-3 inline-block shadow-sm'
      : 'text-[15px] leading-relaxed text-gray-700 dark:text-gray-300 pt-2';

    msgDiv.innerHTML = `
      ${iconHtml}
      <div class="flex-1 space-y-1 ${alignClass}">
        <p class="font-medium text-sm text-gray-900 dark:text-gray-100 ${isUser ? 'mr-1' : ''}">${senderName}</p>
        <div class="flex ${isUser ? 'justify-end' : 'justify-start'}">
          <divll class="${bubbleClass}">${text}</div>
        </div>
      </div>
    `;

    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  const showTypingIndicator = () => {
    const msgDiv = document.createElement('div');
    msgDiv.id = 'typing-indicator';
    msgDiv.className = 'flex gap-4 chat-bubble-container';
    msgDiv.innerHTML = `
      <div class="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0 text-brand-600">
        <i class="fa-solid fa-robot"></i>
      </div>
      <div class="flex-1 space-y-2">
        <p class="font-medium text-sm text-gray-900 dark:text-gray-100">Study Assistant</p>
        <div class="flex gap-1 items-center pt-2 h-6">
          <div class="w-2 h-2 bg-brand-400 rounded-full typing-dot"></div>
          <div class="w-2 h-2 bg-brand-400 rounded-full typing-dot"></div>
          <div class="w-2 h-2 bg-brand-400 rounded-full typing-dot"></div>
        </div>
      </div>
    `;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  const removeTypingIndicator = () => {
    const ind = document.getElementById('typing-indicator');
    if (ind) ind.remove();
  }

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      chatForm.dispatchEvent(new Event('submit'));
    }
  });

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = chatInput.value.trim();
    if (!val || !isPdfUploaded) return;

    const apiKeyInput = document.getElementById('gemini-api-key').value;
    if (!apiKeyInput) {
      alert("Please enter a Gemini API Key to use the chat feature.");
      return;
    }

    addMessage(val, true);
    chatInput.value = '';

    // Auto-resize reset
    chatInput.style.height = 'auto';

    // Call Gemini API for chat response
    showTypingIndicator();

    try {
      const userLevelSelect = document.getElementById('user-level');
      const userLevel = userLevelSelect ? userLevelSelect.value : 'Beginner';

      let contextText = "No document context available.";
      if (window.pdfTextContext) {
        contextText = window.pdfTextContext.substring(0, 30000);
      } else if (window.pdfImageContext) {
        contextText = "Image provided as context. Please answer the user's question based on the image.";
      }

      const prompt = `${getSystemPromptTemplate(userLevel)}

==================================================
DOCUMENT CONTEXT
================
${contextText}

==================================================
USER QUESTION
=============
${val}`;

      const parts = [{ text: prompt }];
      if (window.pdfImageContext) {
        parts.push(window.pdfImageContext);
      }

      const response = await callGeminiAPIWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKeyInput}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: parts }]
        })
      });

      const data = await response.json();
      const answer = data.candidates[0].content.parts[0].text;

      removeTypingIndicator();
      addMessage(window.marked ? marked.parse(answer) : answer, false);
      
      // Speak the answer aloud
      if (typeof speakAiResponse === 'function') {
        speakAiResponse(answer);
      }

    } catch (err) {
      console.error(err);
      removeTypingIndicator();
      addMessage("Sorry, I encountered an error while trying to answer that. Please check your API key and connection.", false);
    }
  });

  // Auto-resize textarea
  chatInput.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
  });

  /* --- Tabs Logic --- */
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Deactivate all
      tabBtns.forEach(b => {
        b.classList.remove('active', 'border-b-2', 'border-brand-500', 'text-brand-600', 'dark:text-brand-400');
        b.classList.add('text-gray-500');
      });
      tabPanes.forEach(p => p.classList.add('hidden'));

      // Activate clicked
      btn.classList.remove('text-gray-500');
      btn.classList.add('active', 'border-b-2', 'border-brand-500', 'text-brand-600', 'dark:text-brand-400');

      const targetId = btn.getAttribute('data-target');
      document.getElementById(targetId).classList.remove('hidden');
    });
  });

  /* --- Quiz Submission Logic --- */
  const btnSubmitQuiz = document.getElementById('btn-submit-quiz');
  if (btnSubmitQuiz) {
    btnSubmitQuiz.addEventListener('click', () => {
      if (!window.currentQuizData) return;
      
      const scoreContainer = document.getElementById('quiz-score-container');
      const scoreText = document.getElementById('quiz-score-text');
      
      let score = 0;
      const total = window.currentQuizData.length;
      
      window.currentQuizData.forEach((item, qIndex) => {
        const selected = document.querySelector(`input[name="quiz-q${qIndex}"]:checked`);
        const itemEl = document.querySelector(`.quiz-item[data-question-index="${qIndex}"]`);
        if (!itemEl) return;
        
        // Show correct answer text
        const revealEl = itemEl.querySelector('.answer-reveal');
        if (revealEl) revealEl.classList.remove('hidden');
        
        const correctIndex = parseInt(item.a);
        
        // Disable all inputs in this question
        itemEl.querySelectorAll('input[type="radio"]').forEach(radio => {
          radio.disabled = true;
          // Highlight correct option
          if (parseInt(radio.value) === correctIndex) {
            radio.closest('.quiz-option').classList.add('bg-green-100', 'dark:bg-green-900/40', 'border-green-300', 'dark:border-green-700');
          }
        });
        
        if (selected && parseInt(selected.value) === correctIndex) {
          score++;
        } else if (selected) {
          // Highlight incorrect selection
          selected.closest('.quiz-option').classList.add('bg-red-100', 'dark:bg-red-900/40', 'border-red-300', 'dark:border-red-700');
        }
      });
      
      if (scoreText) scoreText.textContent = `${score}/${total}`;
      if (scoreContainer) scoreContainer.classList.remove('hidden');
      btnSubmitQuiz.classList.add('hidden');
      
      // Auto scroll to score
      if (scoreContainer) {
         scoreContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  /* --- User Level Change Logic --- */
  const userLevelSelectGlobal = document.getElementById('user-level');
  if (userLevelSelectGlobal) {
    userLevelSelectGlobal.addEventListener('change', async (e) => {
      if (!isPdfUploaded || !window.pdfTextContext) return;
      
      const apiKeyInput = document.getElementById('gemini-api-key').value;
      if (!apiKeyInput) {
        alert("Please enter a Gemini API Key to adapt the content to the new level.");
        return;
      }

      // Show loading state
      uploadSuccess.classList.add('hidden');
      uploadProgress.classList.remove('hidden');
      uploadStatus.textContent = `Adapting content to ${e.target.value} level...`;
      uploadBar.style.width = '50%';
      uploadPercent.textContent = '50%';

      try {
        const aiData = await analyzeDocumentWithGemini(window.pdfTextContext);
        
        uploadBar.style.width = '100%';
        uploadPercent.textContent = '100%';
        
        setTimeout(() => {
          uploadProgress.classList.add('hidden');
          uploadSuccess.classList.remove('hidden');
          renderAnalysis(aiData);
          addMessage(`I have adapted the study materials to the ${e.target.value} level. Let me know if you have any questions!`, false);
        }, 500);
      } catch (err) {
        console.error(err);
        alert("Error adapting content: " + err.message);
        uploadProgress.classList.add('hidden');
        uploadSuccess.classList.remove('hidden');
      }
    });
  }

  /* --- Camera Feature Logic --- */
  const btnCamera = document.getElementById('btn-camera');
  const cameraModal = document.getElementById('camera-modal');
  const btnCloseCamera = document.getElementById('btn-close-camera');
  const btnSwitchCamera = document.getElementById('btn-switch-camera');
  const cameraFeed = document.getElementById('camera-feed');
  const btnCapturePhoto = document.getElementById('btn-capture-photo');
  const cameraLoading = document.getElementById('camera-loading');
  const cameraError = document.getElementById('camera-error');
  const cameraFlash = document.getElementById('camera-flash');

  const imagePreviewModal = document.getElementById('image-preview-modal');
  const previewImage = document.getElementById('preview-image');
  const btnRetakePhoto = document.getElementById('btn-retake-photo');
  const btnCancelPreview = document.getElementById('btn-cancel-preview');
  const btnUploadPhoto = document.getElementById('btn-upload-photo');

  let cameraStream = null;
  let currentFacingMode = 'environment';
  let capturedBlob = null;
  let capturedFile = null;

  const startCameraStream = async () => {
    cameraLoading.classList.remove('hidden');
    cameraError.classList.add('hidden');
    
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: currentFacingMode }
      });
      cameraFeed.srcObject = cameraStream;
      
      cameraFeed.onloadedmetadata = () => {
        cameraLoading.classList.add('hidden');
      };
    } catch (err) {
      console.error("Camera access error:", err);
      cameraLoading.classList.add('hidden');
      cameraError.classList.remove('hidden');
    }
  };

  const closeCameraStream = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }
    cameraFeed.srcObject = null;
  };

  if (btnCamera) {
    btnCamera.addEventListener('click', () => {
      cameraModal.classList.remove('hidden');
      startCameraStream();
    });
  }

  if (btnCloseCamera) {
    btnCloseCamera.addEventListener('click', () => {
      cameraModal.classList.add('hidden');
      closeCameraStream();
    });
  }

  if (btnSwitchCamera) {
    btnSwitchCamera.addEventListener('click', () => {
      currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
      startCameraStream();
    });
  }

  if (btnCapturePhoto) {
    btnCapturePhoto.addEventListener('click', () => {
      if (!cameraStream) return;

      // Flash animation
      cameraFlash.classList.remove('opacity-0');
      cameraFlash.classList.add('opacity-100');
      setTimeout(() => {
        cameraFlash.classList.remove('opacity-100');
        cameraFlash.classList.add('opacity-0');
      }, 150);

      const canvas = document.createElement('canvas');
      canvas.width = cameraFeed.videoWidth;
      canvas.height = cameraFeed.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (currentFacingMode === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(cameraFeed, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        capturedBlob = blob;
        capturedFile = new File([blob], "captured-note.jpg", { type: "image/jpeg" });
        
        const objectUrl = URL.createObjectURL(blob);
        previewImage.src = objectUrl;
        
        closeCameraStream();
        cameraModal.classList.add('hidden');
        imagePreviewModal.classList.remove('hidden');
      }, 'image/jpeg', 0.9);
    });
  }

  if (btnRetakePhoto) {
    btnRetakePhoto.addEventListener('click', () => {
      imagePreviewModal.classList.add('hidden');
      cameraModal.classList.remove('hidden');
      startCameraStream();
    });
  }

  if (btnCancelPreview) {
    btnCancelPreview.addEventListener('click', () => {
      imagePreviewModal.classList.add('hidden');
      capturedBlob = null;
      capturedFile = null;
    });
  }

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = error => reject(error);
  });

  const handleImageUpload = async (file) => {
    if (!file) return;

    const apiKeyInput = document.getElementById('gemini-api-key').value;
    if (!apiKeyInput) {
      alert("Please enter your Gemini API Key in the top right header to analyze documents.");
      return;
    }

    // Switch UI to Progress state
    uploadContent.classList.add('hidden');
    uploadProgress.classList.remove('hidden');
    uploadFilename.textContent = file.name;
    uploadBar.style.width = '0%';
    uploadPercent.textContent = '0%';

    // Create link to view Image
    const objectUrl = URL.createObjectURL(file);
    activeFilename.innerHTML = `<a href="${objectUrl}" target="_blank" onclick="event.stopPropagation()" class="hover:underline text-brand-600 dark:text-brand-400" title="Click to open in new tab">${file.name}</a>`;

    // Setup the Document Image Preview UI
    const pdfViewerFrame = document.getElementById('pdf-viewer-frame');
    const imageViewerContainer = document.getElementById('image-viewer-container');
    const documentImagePreview = document.getElementById('document-image-preview');
    
    if (pdfViewerFrame) pdfViewerFrame.classList.add('hidden');
    if (imageViewerContainer) imageViewerContainer.classList.remove('hidden');
    if (documentImagePreview) documentImagePreview.src = objectUrl;

    try {
      uploadStatus.textContent = "Extracting text using Gemini Multimodal OCR...";
      uploadBar.style.width = '40%';
      uploadPercent.textContent = '40%';

      const base64Data = await fileToBase64(file);
      const imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: file.type
        }
      };
      
      // Store the image globally for chat context
      window.pdfImageContext = imagePart;
      window.pdfTextContext = null; // Clear old text context

      uploadStatus.textContent = "Generating study materials & reading handwritten notes...";
      uploadBar.style.width = '70%';
      uploadPercent.textContent = '70%';

      const aiData = await analyzeDocumentWithGemini(null, imagePart);

      uploadBar.style.width = '100%';
      uploadPercent.textContent = '100%';

      setTimeout(() => {
        // Finish Upload UI
        uploadProgress.classList.add('hidden');
        uploadSuccess.classList.remove('hidden');
        isPdfUploaded = true;

        // Enable Chat Input
        chatInput.disabled = false;
        btnSend.disabled = false;
        chatInput.focus();

        // Generate Dashboard
        dashboardEmpty.classList.add('hidden');
        dashboardContent.classList.remove('hidden');
        dashboardContent.classList.add('flex');

        renderAnalysis(aiData);

        // Add System Message to Chat
        addMessage(`I successfully extracted text from your image using OCR! 📸 Check out the "Document" tab to see exactly what I read. I've populated the Analysis Dashboard. Ask me anything about the image!`, false);

      }, 500);

    } catch (error) {
      console.error(error);
      alert("Error analyzing Image: " + error.message);
      uploadProgress.classList.add('hidden');
      uploadContent.classList.remove('hidden');
      pdfUpload.value = '';
    }
  };

  if (btnUploadPhoto) {
    btnUploadPhoto.addEventListener('click', () => {
      if (!capturedFile) return;
      imagePreviewModal.classList.add('hidden');
      handleImageUpload(capturedFile);
    });
  }

  /* --- Custom Cursor Logic --- */
  const cursorDot = document.getElementById('cursor-dot');
  const cursorFollower = document.getElementById('cursor-follower');

  // Only initialize if we're on a non-touch device with a fine pointer
  if (cursorDot && cursorFollower && window.matchMedia('(pointer: fine)').matches) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX;
    let dotY = mouseY;
    let followerX = mouseX;
    let followerY = mouseY;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (cursorDot.style.opacity === '0' || cursorDot.style.opacity === '') {
        cursorDot.style.opacity = 1;
        cursorFollower.style.opacity = 1;
      }
    });

    const animateCursor = () => {
      dotX += (mouseX - dotX) * 0.5; // Faster tracking
      dotY += (mouseY - dotY) * 0.5;
      
      followerX += (mouseX - followerX) * 0.15; // Slower, smoother trailing
      followerY += (mouseY - followerY) * 0.15;

      cursorDot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      cursorFollower.style.transform = `translate3d(${followerX}px, ${followerY}px, 0) translate(-50%, -50%)`;

      requestAnimationFrame(animateCursor);
    };

    requestAnimationFrame(animateCursor);

    // Hover Interaction States
    const applyHoverListeners = (elements) => {
      elements.forEach(el => {
        el.addEventListener('mouseenter', () => {
          document.body.classList.add('cursor-hover');
        });
        el.addEventListener('mouseleave', () => {
          document.body.classList.remove('cursor-hover');
        });
      });
    };
    
    // Initial static elements
    const interactiveElements = document.querySelectorAll('a, button, input, select, textarea, label, .quiz-option, .group');
    applyHoverListeners(interactiveElements);

    // MutationObserver to apply hover states to dynamically added elements (like quiz options or AI chat bubbles)
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        if (mutation.addedNodes.length) {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === 1) { // Element node
              const newInteractives = node.querySelectorAll('a, button, input, select, textarea, label, .quiz-option, .group');
              if (node.matches && node.matches('a, button, input, select, textarea, label, .quiz-option, .group')) {
                applyHoverListeners([node]);
              }
              applyHoverListeners(newInteractives);
            }
          });
        }
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Click Animations
    document.addEventListener('mousedown', () => document.body.classList.add('cursor-clicking'));
    document.addEventListener('mouseup', () => document.body.classList.remove('cursor-clicking'));

    // Hide when leaving window
    document.addEventListener('mouseleave', () => document.body.classList.add('cursor-hidden'));
    document.addEventListener('mouseenter', () => document.body.classList.remove('cursor-hidden'));
  }

});
