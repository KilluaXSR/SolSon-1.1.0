import type { Language } from '../types/solson';

export interface TranslationDictionary {
  appName: string;
  nav: {
    mainBranch: string;
    conversationsBranch: string;
    newChat: string;
    library: string;
    webBrowser: string;
    settings: string;
    searchChatsPlaceholder: string;
    noConversations: string;
    renameChat: string;
    deleteChat: string;
    saveName: string;
    cancel: string;
    openMenu: string;
    closeMenu: string;
  };
  chat: {
    openingPhrase: string;
    openingHint: string;
    composerPlaceholder: string;
    send: string;
    voiceInput: string;
    voiceListening: string;
    voiceUnsupported: string;
    webSearchToggle: string;
    webSearchOn: string;
    webSearchOff: string;
    synthesizing: string;
    searchingWeb: string;
    loadingModelRam: string;
    evaluatingPrompt: string;
    generatingTokens: string;
    tokensLabel: string;
    stopGeneration: string;
    requestCancelled: string;
    cancelledNote: string;
    modelReadyShort: string;
    modelLoadingShort: string;
    sourcedContextTitle: string;
    sourcedDisclaimer: string;
    openInBrowser: string;
    copy: string;
    copied: string;
    regenerate: string;
    like: string;
    dislike: string;
    retry: string;
    requestFailed: string;
    offlineGuideTitle: string;
    offlineGuideBody: string;
    embeddedGuideBody: string;
    embeddedModelMissing: string;
    openSettings: string;
    renameTitlePrompt: string;
    activeModelLabel: string;
  };
  browser: {
    title: string;
    subtitle: string;
    searchOrUrlPlaceholder: string;
    go: string;
    searching: string;
    loadingPage: string;
    resultsCount: string;
    noResults: string;
    emptyTitle: string;
    emptyBody: string;
    openReader: string;
    openExternal: string;
    askSolSonWithResults: string;
    askSolSonWithPage: string;
    backToResults: string;
    pageLoadError: string;
    onlineNotice: string;
  };
  library: {
    title: string;
    subtitle: string;
    filterAll: string;
    filterImages: string;
    filterVideos: string;
    importMedia: string;
    emptyTitle: string;
    emptyBody: string;
    engineNoticeTitle: string;
    engineNoticeBody: string;
    createdAt: string;
    fileSize: string;
    mediaType: string;
    source: string;
    deleteMedia: string;
    closePreview: string;
    imageLabel: string;
    videoLabel: string;
  };
  settings: {
    title: string;
    subtitle: string;
    tabs: {
      models: string;
      memory: string;
      appearance: string;
      privacy: string;
    };
    modelsSection: {
      activeModelTitle: string;
      activeModelSubtitle: string;
      n1Tag: string;
      n1Desc: string;
      n2Tag: string;
      n2Desc: string;
      selectedBadge: string;
      selectModel: string;
      installedBadge: string;
      notInstalledBadge: string;
      loadedInRamBadge: string;
      downloadModel: string;
      downloading: string;
      cancelDownload: string;
      importGguf: string;
      removeModel: string;
      unloadRam: string;
      singleThreadNotice: string;
      runtimeModeTitle: string;
      runtimeModeEmbedded: string;
      runtimeModeExternal: string;
      runtimeModeHint: string;
      verifyEngine: string;
      verifyingEngine: string;
      endpointTitle: string;
      endpointHint: string;
      testConnection: string;
      testing: string;
      statusConnected: string;
      statusOffline: string;
      detectedModel: string;
      ramBudgetTitle: string;
      ramBudgetDesc: string;
      threads: string;
      contextSize: string;
      batchSize: string;
      maxTokens: string;
      temperature: string;
      termuxCommandTitle: string;
      copyCommand: string;
      commandCopied: string;
      singleModelWarning: string;
    };
    memorySection: {
      title: string;
      subtitle: string;
      includeInChat: string;
      includeInChatDesc: string;
      nameLabel: string;
      namePlaceholder: string;
      selfDescLabel: string;
      selfDescPlaceholder: string;
      topicLabel: string;
      topicPlaceholder: string;
      charLabel: string;
      charPlaceholder: string;
      additionalTitle: string;
      addNoteLabel: string;
      addNoteValue: string;
      addNoteBtn: string;
      deleteNote: string;
      clearAllMemory: string;
      confirmClearMemory: string;
      memorySavedNotice: string;
      distinctionTitle: string;
      distinction1: string;
      distinction2: string;
      distinction3: string;
    };
    appearanceSection: {
      themeTitle: string;
      themeDesc: string;
      themeAuto: string;
      themeLight: string;
      themeDark: string;
      languageTitle: string;
      languageDesc: string;
      langEnglish: string;
      langArabic: string;
    };
    privacySection: {
      accountFreeTitle: string;
      accountFreeDesc: string;
      searchKeyTitle: string;
      searchKeyDesc: string;
      searchKeyPlaceholder: string;
      syncTitle: string;
      syncDesc: string;
      dangerZoneTitle: string;
      deleteAllData: string;
      deleteAllConfirm: string;
      deleteAllDone: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    appName: 'SolSon',
    nav: {
      mainBranch: 'Workspace',
      conversationsBranch: 'Conversations',
      newChat: 'New Chat',
      library: 'Library',
      webBrowser: 'Web Browser',
      settings: 'Settings',
      searchChatsPlaceholder: 'Filter conversations...',
      noConversations: 'No conversations yet',
      renameChat: 'Rename conversation',
      deleteChat: 'Delete conversation',
      saveName: 'Save',
      cancel: 'Cancel',
      openMenu: 'Open navigation',
      closeMenu: 'Close navigation',
    },
    chat: {
      openingPhrase: 'General Question',
      openingHint: 'Local inference via llama.cpp · Complete-response mode',
      composerPlaceholder: 'Write a message...',
      send: 'Send message',
      voiceInput: 'Voice input',
      voiceListening: 'Listening...',
      voiceUnsupported: 'Voice input unavailable in this browser',
      webSearchToggle: 'Web search',
      webSearchOn: 'Search on',
      webSearchOff: 'Local only',
      synthesizing: 'Completing response locally...',
      searchingWeb: 'Searching the web for verified sources...',
      loadingModelRam: 'Loading model into RAM...',
      evaluatingPrompt: 'Evaluating prompt',
      generatingTokens: 'Generating locally',
      tokensLabel: 'tokens',
      stopGeneration: 'Stop',
      requestCancelled: 'Generation stopped',
      cancelledNote: 'You stopped this response before completion.',
      modelReadyShort: 'Ready',
      modelLoadingShort: 'Loading...',
      sourcedContextTitle: 'Retrieved Web Sources',
      sourcedDisclaimer: 'Information below was retrieved live from the web and passed to the local model.',
      openInBrowser: 'Open in Browser',
      copy: 'Copy',
      copied: 'Copied',
      regenerate: 'Regenerate',
      like: 'Helpful',
      dislike: 'Not helpful',
      retry: 'Retry',
      requestFailed: 'Local model unavailable',
      offlineGuideTitle: 'Local model not ready',
      offlineGuideBody:
        'Start llama-server in Termux on localhost for the selected model, then retry without retyping your message.',
      embeddedGuideBody:
        'Install or import the selected Qwen3 GGUF model into device storage under Engine Settings, then tap Retry.',
      embeddedModelMissing: 'The selected local model is not installed in device storage yet.',
      openSettings: 'Engine Settings',
      renameTitlePrompt: 'Conversation title',
      activeModelLabel: 'Active model',
    },
    browser: {
      title: 'Web Browser',
      subtitle: 'Online search and clean page reader · Connects to internet only on request',
      searchOrUrlPlaceholder: 'Search the web or enter a URL (e.g. wikipedia.org)...',
      go: 'Search',
      searching: 'Searching the web...',
      loadingPage: 'Loading readable page...',
      resultsCount: 'results',
      noResults: 'No web results matched that query.',
      emptyTitle: 'Online Web Browser',
      emptyBody: 'Enter a search query or paste a web address. Local conversations and memory stay on your device.',
      openReader: 'Read Page',
      openExternal: 'Source Link',
      askSolSonWithResults: 'Send Sources to New Chat',
      askSolSonWithPage: 'Ask SolSon About This Page',
      backToResults: 'Back to Results',
      pageLoadError: 'Could not retrieve this webpage.',
      onlineNotice: 'Internet active for browsing',
    },
    library: {
      title: 'Media Library',
      subtitle: 'Local storage for generated or imported images and videos',
      filterAll: 'All',
      filterImages: 'Images',
      filterVideos: 'Videos',
      importMedia: 'Import Local Media',
      emptyTitle: 'Library is empty',
      emptyBody: 'No generated or saved images and videos are stored on this device yet.',
      engineNoticeTitle: 'Text-Only Local Models Active',
      engineNoticeBody:
        'N1 (Qwen3-0.6B) and N2 (Qwen3-1.7B) are pure language models and do not generate images or videos. Media generation remains disabled until a compatible local media engine is connected; you can still organize and inspect local media files here.',
      createdAt: 'Added',
      fileSize: 'Size',
      mediaType: 'Format',
      source: 'Origin',
      deleteMedia: 'Delete Item',
      closePreview: 'Close Preview',
      imageLabel: 'Image',
      videoLabel: 'Video',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Local models, memory transparency, appearance, and privacy controls',
      tabs: {
        models: 'Models & Engine',
        memory: 'Local Memory',
        appearance: 'Theme & Language',
        privacy: 'Search & Privacy',
      },
      modelsSection: {
        activeModelTitle: 'Local AI Model Selection',
        activeModelSubtitle: 'Only one model should run at a time on 3.7 GB RAM hardware. Switching preserves all chat history.',
        n1Tag: 'N1 · Fast & Light',
        n1Desc: 'Qwen3-0.6B Q4_K_M (qwen3.gguf) · Lowest memory footprint (~620 MB), ideal for quick daily tasks.',
        n2Tag: 'N2 · Deeper Reasoning',
        n2Desc: 'Qwen3-1.7B Q4_K_M (qwen3-1.7b.gguf) · Stronger reasoning (~1.45 GB), keep context conservative.',
        selectedBadge: 'Selected',
        selectModel: 'Use Model',
        installedBadge: 'Installed locally',
        notInstalledBadge: 'Not installed',
        loadedInRamBadge: 'Loaded in RAM',
        downloadModel: 'Install Open-Source Model',
        downloading: 'Installing locally...',
        cancelDownload: 'Cancel',
        importGguf: 'Import .gguf',
        removeModel: 'Remove',
        unloadRam: 'Unload RAM',
        singleThreadNotice:
          'Running on 1 WASM thread inside embedded preview. Open in a dedicated browser tab or installed mobile app to unlock 4-thread speed.',
        runtimeModeTitle: 'Built-In Engine Architecture',
        runtimeModeEmbedded: 'Embedded llama.cpp (100% Offline)',
        runtimeModeExternal: 'External Local Server',
        runtimeModeHint: 'Runs llama.cpp directly inside the app via WebAssembly and stores Qwen3 GGUF weights in local device storage with zero cloud inference.',
        verifyEngine: 'Verify Engine',
        verifyingEngine: 'Verifying...',
        endpointTitle: 'Local llama.cpp HTTP Endpoint',
        endpointHint: 'Default Termux localhost endpoint is http://127.0.0.1:8080',
        testConnection: 'Test Connection',
        testing: 'Probing...',
        statusConnected: 'Connected',
        statusOffline: 'Unreachable',
        detectedModel: 'Loaded model',
        ramBudgetTitle: 'Resource & Memory Optimization',
        ramBudgetDesc: 'Conservative defaults tailored for ARM64 devices with ~3.7 GB total RAM.',
        threads: 'CPU Threads',
        contextSize: 'Context Window (tokens)',
        batchSize: 'Batch Size',
        maxTokens: 'Max Output Tokens',
        temperature: 'Temperature',
        termuxCommandTitle: 'Termux Launch Command',
        copyCommand: 'Copy Command',
        commandCopied: 'Copied',
        singleModelWarning: 'Stop any active model process before starting the other model to prevent out-of-memory kills.',
      },
      memorySection: {
        title: 'Persistent Local Memory',
        subtitle: 'Transparent profile stored strictly on your device. Conversations are never silently converted into permanent memory.',
        includeInChat: 'Inject Memory Into Prompts',
        includeInChatDesc: 'Include the profile below as system context for new completions.',
        nameLabel: 'Name',
        namePlaceholder: 'How SolSon should address you',
        selfDescLabel: 'About Yourself',
        selfDescPlaceholder: 'Role, background, or current focus',
        topicLabel: 'Interesting Topic',
        topicPlaceholder: 'Subjects you frequently explore',
        charLabel: 'General Characteristic',
        charPlaceholder: 'Preferred tone, brevity, or style',
        additionalTitle: 'Additional Personal Context',
        addNoteLabel: 'Label (e.g. Device)',
        addNoteValue: 'Detail (e.g. ARM64 4GB RAM)',
        addNoteBtn: 'Add Entry',
        deleteNote: 'Remove entry',
        clearAllMemory: 'Clear All Memory',
        confirmClearMemory: 'Tap again to confirm clearing all memory',
        memorySavedNotice: 'Saved locally on device',
        distinctionTitle: 'Three-Layer Memory Architecture',
        distinction1: '1. Conversation History — Saved chats stored locally per thread.',
        distinction2: '2. Persistent User Memory — Explicit profile fields managed right here.',
        distinction3: '3. Temporary Context — Bounded sliding window passed per inference call.',
      },
      appearanceSection: {
        themeTitle: 'Color Theme',
        themeDesc: 'Automatic follows your device appearance preference.',
        themeAuto: 'Automatic',
        themeLight: 'Light',
        themeDark: 'Dark',
        languageTitle: 'Interface Language',
        languageDesc: 'Switches all labels, layouts, directional icons, and alignment.',
        langEnglish: 'English (LTR)',
        langArabic: 'العربية (RTL)',
      },
      privacySection: {
        accountFreeTitle: 'Zero Accounts, Local First',
        accountFreeDesc: 'SolSon requires no sign-in or registration. Conversations, memory, and media remain on this device.',
        searchKeyTitle: 'Optional Web Search API Key',
        searchKeyDesc:
          'SolSon performs live web search out of the box without a key. If you prefer Brave Search API, enter your key below (kept locally).',
        searchKeyPlaceholder: 'Optional Brave Search subscription token',
        syncTitle: 'Synchronization',
        syncDesc: 'Cloud synchronization is disabled by default so local conversations never leave your device silently.',
        dangerZoneTitle: 'Device Data Management',
        deleteAllData: 'Delete All Local Data',
        deleteAllConfirm: 'Tap again to permanently erase all chats, memory, and media',
        deleteAllDone: 'All local data cleared',
      },
    },
  },
  ar: {
    appName: 'SolSon',
    nav: {
      mainBranch: 'مساحة العمل',
      conversationsBranch: 'المحادثات',
      newChat: 'محادثة جديدة',
      library: 'المكتبة',
      webBrowser: 'متصفح الويب',
      settings: 'الإعدادات',
      searchChatsPlaceholder: 'تصفية المحادثات...',
      noConversations: 'لا توجد محادثات بعد',
      renameChat: 'إعادة تسمية المحادثة',
      deleteChat: 'حذف المحادثة',
      saveName: 'حفظ',
      cancel: 'إلغاء',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
    },
    chat: {
      openingPhrase: 'سؤال عام',
      openingHint: 'تشغيل محلي عبر llama.cpp · عرض الإجابة بعد اكتمالها',
      composerPlaceholder: 'اكتب رسالتك هنا...',
      send: 'إرسال الرسالة',
      voiceInput: 'إدخال صوتي',
      voiceListening: 'جاري الاستماع...',
      voiceUnsupported: 'الإدخال الصوتي غير مدعوم في هذا المتصفح',
      webSearchToggle: 'بحث الويب',
      webSearchOn: 'البحث مفعّل',
      webSearchOff: 'محلي فقط',
      synthesizing: 'جاري إكمال الإجابة محلياً...',
      searchingWeb: 'جاري البحث في الويب عن مصادر موثوقة...',
      loadingModelRam: 'جاري تحميل النموذج في الذاكرة...',
      evaluatingPrompt: 'جاري معالجة النص',
      generatingTokens: 'جاري التوليد محلياً',
      tokensLabel: 'رمز',
      stopGeneration: 'إيقاف',
      requestCancelled: 'تم إيقاف التوليد',
      cancelledNote: 'تم إيقاف هذا الرد قبل اكتماله.',
      modelReadyShort: 'جاهز',
      modelLoadingShort: 'جاري التحميل...',
      sourcedContextTitle: 'مصادر الويب المسترجعة',
      sourcedDisclaimer: 'المعلومات أدناه تم جلبها مباشرة من الويب وتمريرها للنموذج المحلي.',
      openInBrowser: 'فتح في المتصفح',
      copy: 'نسخ',
      copied: 'تم النسخ',
      regenerate: 'إعادة التوليد',
      like: 'مفيد',
      dislike: 'غير مفيد',
      retry: 'إعادة المحاولة',
      requestFailed: 'النموذج المحلي غير متاح',
      offlineGuideTitle: 'النموذج المحلي غير جاهز',
      offlineGuideBody:
        'قم بتشغيل llama-server داخل Termux على localhost للنموذج المحدد، ثم أعد المحاولة دون فقدان رسالتك.',
      embeddedGuideBody:
        'قم بتثبيت أو استيراد ملف GGUF للنموذج المحدد داخل تخزين الجهاز من إعدادات المحرك، ثم اضغط إعادة المحاولة.',
      embeddedModelMissing: 'النموذج المحلي المحدد غير مثبت في ذاكرة التطبيق بعد.',
      openSettings: 'إعدادات المحرك',
      renameTitlePrompt: 'عنوان المحادثة',
      activeModelLabel: 'النموذج النشط',
    },
    browser: {
      title: 'متصفح الويب',
      subtitle: 'بحث مباشر وقارئ صفحات · يتصل بالإنترنت عند الطلب فقط',
      searchOrUrlPlaceholder: 'ابحث في الويب أو أدخل رابطاً (مثل wikipedia.org)...',
      go: 'بحث',
      searching: 'جاري البحث في الويب...',
      loadingPage: 'جاري تحميل الصفحة...',
      resultsCount: 'نتائج',
      noResults: 'لم يتم العثور على نتائج مطابقة.',
      emptyTitle: 'متصفح الويب المتصل',
      emptyBody: 'أدخل عبارة بحث أو الصق رابط موقع. تبقى محادثاتك وذاكرتك المحلية على جهازك فقط.',
      openReader: 'قراءة الصفحة',
      openExternal: 'الرابط الأصلي',
      askSolSonWithResults: 'إرسال المصادر لمحادثة جديدة',
      askSolSonWithPage: 'اسأل SolSon عن هذه الصفحة',
      backToResults: 'العودة إلى النتائج',
      pageLoadError: 'تعذر جلب محتوى هذه الصفحة.',
      onlineNotice: 'الاتصال بالإنترنت نشط للتصفح',
    },
    library: {
      title: 'مكتبة الوسائط',
      subtitle: 'تخزين محلي للصور ومقاطع الفيديو المولدة أو المستوردة',
      filterAll: 'الكل',
      filterImages: 'الصور',
      filterVideos: 'الفيديو',
      importMedia: 'استيراد وسائط محلية',
      emptyTitle: 'المكتبة فارغة',
      emptyBody: 'لا توجد صور أو مقاطع فيديو محفوظة على هذا الجهاز حتى الآن.',
      engineNoticeTitle: 'تعمل حالياً نماذج نصية محلية فقط',
      engineNoticeBody:
        'النموذجان N1 (Qwen3-0.6B) و N2 (Qwen3-1.7B) مخصصان للنصوص فقط ولا يولدان صوراً أو فيديو. يظل توليد الوسائط معطلاً حتى ربط محرك توليد متوافق، ويمكنك إدارة واستعراض ملفاتك المحلية هنا.',
      createdAt: 'تاريخ الإضافة',
      fileSize: 'الحجم',
      mediaType: 'النوع',
      source: 'المصدر',
      deleteMedia: 'حذف العنصر',
      closePreview: 'إغلاق المعاينة',
      imageLabel: 'صورة',
      videoLabel: 'فيديو',
    },
    settings: {
      title: 'الإعدادات',
      subtitle: 'إدارة النماذج المحلية، الذاكرة الشفافة، المظهر، والخصوصية',
      tabs: {
        models: 'النماذج والمحرك',
        memory: 'الذاكرة المحلية',
        appearance: 'المظهر واللغة',
        privacy: 'البحث والخصوصية',
      },
      modelsSection: {
        activeModelTitle: 'اختيار نموذج الذكاء الاصطناعي المحلي',
        activeModelSubtitle: 'يُنصح بتشغيل نموذج واحد فقط في وقت واحد لأجهزة 3.7 جيجابايت رام. التبديل يحفظ سجل المحادثات.',
        n1Tag: 'N1 · سريع وخفيف',
        n1Desc: 'Qwen3-0.6B Q4_K_M (qwen3.gguf) · استهلاك ذاكرة منخفض (~620 ميجابايت) ومثالي للمهام اليومية.',
        n2Tag: 'N2 · استدلال أعمق',
        n2Desc: 'Qwen3-1.7B Q4_K_M (qwen3-1.7b.gguf) · قدرة تحليلية أعلى (~1.45 جيجابايت) مع ضبط السياق بعناية.',
        selectedBadge: 'محدد',
        selectModel: 'تفعيل النموذج',
        installedBadge: 'مثبت محلياً',
        notInstalledBadge: 'غير مثبت',
        loadedInRamBadge: 'محمّل بالذاكرة',
        downloadModel: 'تثبيت النموذج مفتوح المصدر',
        downloading: 'جاري التثبيت محلياً...',
        cancelDownload: 'إلغاء',
        importGguf: 'استيراد ملف GGUF',
        removeModel: 'إزالة',
        unloadRam: 'تفريغ الذاكرة',
        singleThreadNotice:
          'يعمل المحرك حالياً بخيط واحد داخل إطار المعاينة. افتح التطبيق في نافذة مستقلة أو كتطبيق جوال لتفعيل تسريع 4 خيوط.',
        runtimeModeTitle: 'بنية المحرك المدمج',
        runtimeModeEmbedded: 'llama.cpp المدمج (محلي 100%)',
        runtimeModeExternal: 'خادم محلي خارجي',
        runtimeModeHint: 'يشغّل محرك llama.cpp مباشرة داخل التطبيق عبر WebAssembly ويحفظ نماذج Qwen3 محلياً على الجهاز دون أي اتصال سحابي.',
        verifyEngine: 'فحص المحرك',
        verifyingEngine: 'جاري الفحص...',
        endpointTitle: 'عنوان خادم llama.cpp المحلي',
        endpointHint: 'العنوان الافتراضي في Termux هو http://127.0.0.1:8080',
        testConnection: 'اختبار الاتصال',
        testing: 'جاري الفحص...',
        statusConnected: 'متصل',
        statusOffline: 'غير متصل',
        detectedModel: 'النموذج المحمّل',
        ramBudgetTitle: 'تحسين الذاكرة والمعالج',
        ramBudgetDesc: 'إعدادات متوازنة ومصممة لأجهزة ARM64 ذات ذاكرة ~3.7 جيجابايت.',
        threads: 'خيوط المعالج',
        contextSize: 'طول السياق (Tokens)',
        batchSize: 'حجم الدفعة (Batch)',
        maxTokens: 'أقصى طول للإجابة',
        temperature: 'درجة التنوع (Temperature)',
        termuxCommandTitle: 'أمر التشغيل في Termux',
        copyCommand: 'نسخ الأمر',
        commandCopied: 'تم النسخ',
        singleModelWarning: 'أغلق أي عملية لنموذج سابق قبل تشغيل النموذج الآخر لتجنب نفاد الذاكرة.',
      },
      memorySection: {
        title: 'الذاكرة المحلية الدائمة',
        subtitle: 'ملف تعريفي شفاف يُحفظ على جهازك فقط. لا يتم تحويل المحادثات إلى ذاكرة دائمة دون علمك.',
        includeInChat: 'تضمين الذاكرة في الطلبات',
        includeInChatDesc: 'إضافة البيانات أدناه كسياق تعريفي للإجابات الجديدة.',
        nameLabel: 'الاسم',
        namePlaceholder: 'الاسم الذي يفضله المستخدم',
        selfDescLabel: 'نبذة عنك',
        selfDescPlaceholder: 'التخصص أو الاهتمامات العامة',
        topicLabel: 'موضوع مفضل',
        topicPlaceholder: 'موضوعات تبحث فيها باستمرار',
        charLabel: 'سمة عامة',
        charPlaceholder: 'أسلوب الرد المفضل أو الإيجاز',
        additionalTitle: 'سياق شخصي إضافي',
        addNoteLabel: 'العنوان (مثل: الجهاز)',
        addNoteValue: 'التفاصيل (مثل: ARM64)',
        addNoteBtn: 'إضافة معلومة',
        deleteNote: 'حذف المعلومة',
        clearAllMemory: 'مسح كل الذاكرة',
        confirmClearMemory: 'اضغط مرة أخرى لتأكيد مسح جميع البيانات',
        memorySavedNotice: 'محفوظ محلياً على الجهاز',
        distinctionTitle: 'بنية الذاكرة ثلاثية الطبقات',
        distinction1: '١. سجل المحادثات — محفوظات الجلسات محلياً.',
        distinction2: '٢. الذاكرة الدائمة — الحقول الشخصية التي تديرها هنا بوضوح.',
        distinction3: '٣. السياق المؤقت — نافذة محدودة تُرسل مع كل استعلام.',
      },
      appearanceSection: {
        themeTitle: 'المظهر',
        themeDesc: 'الوضع التلقائي يتبع مظهر النظام على جهازك.',
        themeAuto: 'تلقائي',
        themeLight: 'فاتح',
        themeDark: 'داكن',
        languageTitle: 'لغة التطبيق',
        languageDesc: 'تحديث كامل للواجهة واتجاه التخطيط من اليمين إلى اليسار.',
        langEnglish: 'English (LTR)',
        langArabic: 'العربية (RTL)',
      },
      privacySection: {
        accountFreeTitle: 'بدون حسابات · محلي أولاً',
        accountFreeDesc: 'يعمل SolSon مباشرة دون تسجيل دخول أو حساب. تبقى المحادثات والذاكرة والوسائط على جهازك.',
        searchKeyTitle: 'مفتاح API اختياري للبحث',
        searchKeyDesc:
          'يعمل البحث المباشر في الويب تلقائياً دون مفتاح. يمكنك إدخال مفتاح Brave Search اختيارياً (يُحفظ محلياً).',
        searchKeyPlaceholder: 'مفتاح Brave Search الاختياري',
        syncTitle: 'المزامنة',
        syncDesc: 'المزامنة السحابية معطلة افتراضياً لضمان عدم رفع أي محادثة محلية.',
        dangerZoneTitle: 'إدارة بيانات الجهاز',
        deleteAllData: 'حذف جميع البيانات المحلية',
        deleteAllConfirm: 'اضغط مرة أخرى لحذف كافة المحادثات والذاكرة والوسائط نهائياً',
        deleteAllDone: 'تم مسح جميع البيانات المحلية',
      },
    },
  },
};

export function formatLocalizedDate(isoDate: string, language: Language): string {
  try {
    const date = new Date(isoDate);
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatBytes(bytes: number, language: Language): string {
  if (bytes < 1024) {
    return `${new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US').format(bytes)} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 1 }).format(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 1 }).format(mb)} MB`;
}
