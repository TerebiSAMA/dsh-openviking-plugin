// Generated from the settings UI and command button; one native DSH client.
window.__ModuleLoader__.load({ id: "@openviking/dsh-plugin", factory: (require) => {
    var module = { exports: {} }; var exports = module.exports;
    var __create = Object.create;
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames = Object.getOwnPropertyNames;
    var __getProtoOf = Object.getPrototypeOf;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __export = (target, all) => {
      for (var name in all)
        __defProp(target, name, { get: all[name], enumerable: true });
    };
    var __copyProps = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames(from))
          if (!__hasOwnProp.call(to, key) && key !== except)
            __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
      // If the importer is in node compatibility mode or this is not an ESM
      // file that has been converted to a CommonJS file using a Babel-
      // compatible transform (i.e. "__esModule" has not been set), then set
      // "default" to the CommonJS "module.exports" for node compatibility.
      isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
      mod
    ));
    var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
    
    // ../openviking-dsh-plugin/settings/src/host-entry.js
    var host_entry_exports = {};
    __export(host_entry_exports, {
      apply: () => apply,
      inject: () => inject
    });
    module.exports = __toCommonJS(host_entry_exports);
    var React2 = __toESM(require("react"), 1);
    var import_react2 = require("react");
    var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
    
    // ../openviking-dsh-plugin/settings/src/locales.ts
    var en = {
      nav: "OpenViking",
      title: "OpenViking status",
      overview: "Overview",
      serverTab: "Server",
      subtitle: "Inspect memory writes, knowledge management, service health and the OpenViking workspace.",
      refresh: "Refresh",
      refreshing: "Refreshing\u2026",
      open: "Open OpenViking",
      official: "OpenViking docs",
      eyebrow: "OPENVIKING MEMORY",
      workspace: "Your memory workspace",
      connected: "Connected",
      disconnected: "Not connected",
      version: "Version",
      lastRefresh: "Last refresh",
      never: "Never",
      autoCapture: "Auto capture",
      autoCaptureOn: "Enabled",
      autoCaptureOff: "Disabled",
      autoCaptureHint: "The DSH memory plugin writes each turn to OpenViking.",
      captureSource: "Source",
      captureSourceDefault: "default",
      captureSourceEnv: "environment",
      captureSourceFile: "ovcli.conf",
      commitThreshold: "Commit threshold",
      commitThresholdHint: "Uncommitted tokens before a session is committed.",
      captureMode: "Capture mode",
      localPending: "Local pending",
      localPendingHint: "Queued writes on this machine that failed earlier.",
      memoryTitle: "Memory",
      memoryTotal: "Memory items",
      memoryByCategory: "By category",
      memoryHotness: "By heat",
      memoryStale: "Not accessed in 7 days",
      memoryOldest: "Oldest memory (days)",
      memoryVectorNote: "Counts the memory library; the vector store and referenced memories use other counts.",
      sessionsTitle: "Sessions",
      sessionTotal: "Sessions",
      sessionRecent: "Touched in the last hour",
      sessionLast: "Latest change",
      queueTitle: "Queue",
      queuePending: "Pending",
      queueInProgress: "In progress",
      queueProcessed: "Processed",
      queueErrors: "Errors",
      queueHealthy: "Queue healthy",
      queueDegraded: "Queue has errors",
      componentsTitle: "Components",
      componentReady: "Ready",
      componentNotReady: "Not ready",
      serverConfig: "Server configuration (redacted)",
      serverUrl: "Service address",
      serverApiKey: "API key",
      serverApiKeyMissing: "Not configured",
      serverAuthMode: "Auth mode",
      serverVersion: "Server version",
      serverCheckedAt: "Checked at",
      serverConfigHint: "The key stays in the host process and never reaches the renderer.",
      empty: "No data",
      failed: "Request failed",
      reload: "Retry",
      dismiss: "Dismiss",
      viewOvsync: "OpenViking",
      navChipHint: "OpenViking \xB7 Memory sync for this conversation. Click to compact & sync.",
      topChipHint: "OpenViking \xB7 Memory sync status of this conversation. Click to open the side panel.",
      navNoSession: "No session",
      navConnecting: "Connecting\u2026",
      navOffline: "Offline",
      sidePanel: "OpenViking",
      sidePanelDesc: "Sync status of this conversation, plus memory, tasks and service health.",
      navOverview: "OpenViking overview",
      navOverviewDesc: "Pending queue and sync progress at a glance.",
      navFailedDesc: "Failures still unresolved across conversations.",
      globalTitle: "OpenViking overview",
      globalDesc: "Queue and memory across conversations; the current conversation stays in view while details move to the side panel.",
      globalSessions: "Conversations",
      globalPending: "Pending",
      globalRunning: "Running",
      globalMemories: "Memories",
      globalFailed: "Unresolved failures",
      openRightPanel: "Open side panel",
      currentStep: "Current step",
      stepIdle: "Idle",
      flowTitle: "Memory pipeline",
      flowEyebrow: "OpenViking \xB7 memory pipeline",
      flowSubtitle: "Sessions are captured, extracted, vectorized, then written into long-term memory.",
      flowBusy: "Running",
      flowStepExtract: "LLM extract",
      flowStepEmbed: "Vectorize",
      flowStepWrite: "Index write",
      flowStepsHint: "Processing steps",
      flowStepWaiting: "Waiting",
      flowStepRunning: "Running",
      flowStepDone: "Done",
      stagePending: "Queued",
      stageExtracting: "LLM extraction",
      stageEmbedding: "Embedding",
      stageSemantic: "Semantic indexing",
      stageCompleted: "Completed",
      stageFailed: "Failed",
      stageUnknown: "Unknown step",
      sessionStatusStage: "Step",
      sessionStatus: "Current session",
      sessionStatusId: "Session",
      sessionStatusNone: "No session",
      sessionStatusPending: "Pending / threshold",
      sessionStatusCommits: "Commits",
      sessionStatusLastCommit: "Last commit",
      sessionStatusTask: "Running task",
      sessionStatusIdle: "Idle",
      sessionStatusProgress: "Sync progress",
      syncTitle: "Current conversation sync",
      syncHint: "Submit the current conversation to OpenViking for archiving and memory extraction.",
      syncCompactHint: "Compact the current conversation and submit its memory to OpenViking.",
      syncCompact: "Compact & sync",
      syncCompacting: "Compacting\u2026",
      syncWaiting: "Waiting for the current turn to finish\u2026",
      syncCondensed: "Compacted {n} history items, ~{tokens} tokens saved",
      syncPending: "Pending",
      syncThreshold: "Threshold",
      syncIdle: "Synced",
      syncSyncing: "Syncing",
      syncFailed: "Sync failed",
      syncCommit: "Submit now",
      syncCommitting: "Submitting\u2026",
      syncCommitted: "Submitted, task {id}",
      syncQueued: "Queued\u2026",
      syncExtracting: "Extracting\u2026",
      syncDoneTitle: "Commit finished",
      syncMemories: "memories",
      syncTokens: "tokens",
      syncCancelledTitle: "Commit cancelled",
      syncFailedTitle: "Commit failed",
      studio: "Studio",
      studioLoading: "Loading OpenViking Studio\u2026",
      studioNoUrl: "Set the service address before using Studio.",
      syncLastCommit: "Last commit",
      syncRecentTitle: "Recent commit",
      syncCommits: "Commits",
      syncNever: "never",
      sessionPanelTitle: "Current session",
      sessionPanelDesc: "Compact, commit and recent tasks for this conversation.",
      syncAndCompact: "Compact & sync",
      commitOnly: "Commit only",
      retry: "Retry",
      pendingTokens: "Pending tokens",
      commits: "Commits",
      lastCommit: "Last commit",
      recentSessionTasks: "Recent tasks in this session",
      tasks: "Task center",
      tasksHint: "Background task overview: queued session commits, content writes and other work, with failures and one-click repair.",
      taskTotal: "Tasks",
      taskActive: "Active",
      taskPending: "Pending",
      taskRunning: "Running",
      taskCompleted: "Completed",
      taskFailed: "Recorded failures",
      taskUnresolved: "Unresolved failures",
      taskUnresolvedHint: "Recorded failures include history that may already be recovered; unresolved failures still need repair or manual action.",
      taskCancelled: "Cancelled",
      taskLatest: "Latest activity",
      taskByStatus: "By status",
      taskByType: "By type",
      taskRecent: "Recent tasks",
      taskFailedTitle: "Recorded failures",
      taskNoFailed: "No failed tasks",
      taskNoTasks: "No background tasks yet",
      taskRetry: "Retry",
      taskRepairAll: "One-click repair",
      taskRepairStart: "Repair now",
      taskRepairing: "Repairing\u2026",
      taskRepairHint: "Replays failed tasks that can be retried, and explains configuration problems that need a server-side change.",
      taskRepairResult: "Repair result",
      taskRepairDone: "Processed",
      taskRepaired: "Retried",
      taskCovered: "Already covered",
      taskUnfixed: "Unresolved",
      taskNoPending: "Nothing to submit",
      taskActionRetried: "Re-submitted",
      taskActionCovered: "Covered by a later commit",
      taskActionEmpty: "Nothing to submit",
      taskActionSkipped: "Skipped",
      taskActionUnsupported: "Not repairable",
      taskActionMissing: "Task not found",
      taskCause: "Cause",
      taskCauseNone: "\u2014",
      taskCauseAuth: "Auth failed",
      taskCauseBudget: "Extraction output limit",
      taskCauseTimeout: "Timed out",
      taskCauseCancelled: "Cancelled",
      taskCauseUnknown: "Unknown error",
      taskAdviceNone: "",
      taskAdviceAuth: "The server rejects the VLM key: update vlm.api_key in ov.conf on the NAS and restart openviking.",
      taskAdviceBudget: "Extraction hit the output-token budget: raise vlm.max_tokens on the server, or narrow the capture batch on the DSH side.",
      taskAdviceTimeout: "The VLM call timed out: check the model service or raise vlm.timeout on the server.",
      taskAdviceCancelled: "The task was cancelled; ignore it if no retry is needed.",
      taskAdviceUnknown: "Unrecognized error: retry once and inspect the new error message.",
      settingsTitle: "Settings",
      settingsDesc: "Connection and diagnostics for OpenViking. Writing memories happens in the conversation panel; this page only reads.",
      settingsReadonly: "Read-only: every value here mirrors the server. Changing the threshold or capture mode requires an ov.conf update on the server.",
      testConnection: "Test connection",
      testOk: "Connection succeeded",
      testFailed: "Connection failed",
      connection: "Connection",
      logs: "Logs",
      settingsLogsHint: "Logs stay in the host process. Recent failures and task details live on the OpenViking overview page in the left sidebar.",
      notConnected: "Not connected"
    };
    var zh = {
      nav: "OpenViking",
      title: "OpenViking \u72B6\u6001",
      overview: "\u603B\u89C8",
      serverTab: "\u670D\u52A1\u7AEF\u914D\u7F6E",
      subtitle: "\u67E5\u770B\u8BB0\u5FC6\u5199\u5165\u3001\u77E5\u8BC6\u7BA1\u7406\u3001\u670D\u52A1\u5065\u5EB7\u548C OpenViking \u5DE5\u4F5C\u533A\u3002",
      refresh: "\u5237\u65B0",
      refreshing: "\u5237\u65B0\u4E2D\u2026",
      open: "\u6253\u5F00 OpenViking",
      official: "OpenViking \u5B98\u7F51",
      eyebrow: "OPENVIKING MEMORY",
      workspace: "\u4F60\u7684\u8BB0\u5FC6\u5DE5\u4F5C\u533A",
      connected: "\u5DF2\u8FDE\u63A5",
      disconnected: "\u672A\u8FDE\u63A5",
      version: "\u7248\u672C",
      lastRefresh: "\u6700\u8FD1\u5237\u65B0",
      never: "\u6682\u65E0",
      autoCapture: "\u81EA\u52A8\u8BB0\u5FC6",
      autoCaptureOn: "\u5DF2\u542F\u7528",
      autoCaptureOff: "\u5DF2\u505C\u7528",
      autoCaptureHint: "DSH \u8BB0\u5FC6\u63D2\u4EF6\u628A\u6BCF\u4E00\u8F6E\u5BF9\u8BDD\u5199\u5165 OpenViking\u3002",
      captureSource: "\u53D6\u503C\u6765\u6E90",
      captureSourceDefault: "\u9ED8\u8BA4\u503C",
      captureSourceEnv: "\u73AF\u5883\u53D8\u91CF",
      captureSourceFile: "ovcli.conf",
      commitThreshold: "\u63D0\u4EA4\u9608\u503C",
      commitThresholdHint: "\u4F1A\u8BDD\u7D2F\u8BA1\u672A\u63D0\u4EA4\u7684 token \u8FBE\u5230\u8BE5\u503C\u540E\u81EA\u52A8\u63D0\u4EA4\u3002",
      captureMode: "\u6355\u83B7\u6A21\u5F0F",
      localPending: "\u672C\u673A\u5F85\u5199\u56DE",
      localPendingHint: "\u672C\u673A\u4E0A\u6B64\u524D\u5199\u5165\u5931\u8D25\u3001\u7B49\u5F85\u8865\u507F\u7684\u6761\u76EE\u3002",
      memoryTitle: "\u8BB0\u5FC6",
      memoryTotal: "\u8BB0\u5FC6\u6761\u76EE",
      memoryByCategory: "\u6309\u7C7B\u522B",
      memoryHotness: "\u6309\u70ED\u5EA6",
      memoryStale: "7 \u5929\u672A\u8BBF\u95EE",
      memoryOldest: "\u6700\u65E7\u8BB0\u5FC6\uFF08\u5929\uFF09",
      memoryVectorNote: "\u6B64\u8BA1\u6570\u662F\u8BB0\u5FC6\u5E93\u6761\u76EE\u6570\uFF1B\u5411\u91CF\u6761\u6570\u4E0E\u88AB\u5F15\u7528\u8BB0\u5FC6\u6570\u53E3\u5F84\u4E0D\u540C\u3002",
      sessionsTitle: "\u4F1A\u8BDD",
      sessionTotal: "\u4F1A\u8BDD\u603B\u6570",
      sessionRecent: "\u4E00\u5C0F\u65F6\u5185\u6709\u53D8\u66F4",
      sessionLast: "\u6700\u8FD1\u53D8\u66F4",
      queueTitle: "\u961F\u5217",
      queuePending: "\u5F85\u5904\u7406",
      queueInProgress: "\u5904\u7406\u4E2D",
      queueProcessed: "\u5DF2\u5904\u7406",
      queueErrors: "\u9519\u8BEF",
      queueHealthy: "\u961F\u5217\u6B63\u5E38",
      queueDegraded: "\u961F\u5217\u6709\u9519\u8BEF",
      componentsTitle: "\u7EC4\u4EF6",
      componentReady: "\u5C31\u7EEA",
      componentNotReady: "\u672A\u5C31\u7EEA",
      serverConfig: "\u670D\u52A1\u7AEF\u914D\u7F6E\uFF08\u5DF2\u8131\u654F\uFF09",
      serverUrl: "\u670D\u52A1\u5730\u5740",
      serverApiKey: "API Key",
      serverApiKeyMissing: "\u672A\u914D\u7F6E",
      serverAuthMode: "\u9274\u6743\u65B9\u5F0F",
      serverVersion: "\u670D\u52A1\u7AEF\u7248\u672C",
      serverCheckedAt: "\u91C7\u96C6\u65F6\u95F4",
      serverConfigHint: "Key \u53EA\u7559\u5728\u5BBF\u4E3B\u8FDB\u7A0B\uFF0C\u4E0D\u4F1A\u4E0B\u53D1\u5230\u6E32\u67D3\u8FDB\u7A0B\u3002",
      empty: "\u6682\u65E0\u6570\u636E",
      failed: "\u8BF7\u6C42\u5931\u8D25",
      reload: "\u91CD\u8BD5",
      dismiss: "\u5173\u95ED",
      viewOvsync: "OpenViking",
      navChipHint: "OpenViking \xB7 \u5F53\u524D\u5BF9\u8BDD\u7684\u8BB0\u5FC6\u540C\u6B65\u72B6\u6001\uFF0C\u70B9\u51FB\u538B\u7F29\u5E76\u63D0\u4EA4\u3002",
      topChipHint: "OpenViking \xB7 \u5F53\u524D\u5BF9\u8BDD\u7684\u8BB0\u5FC6\u540C\u6B65\u72B6\u6001\uFF0C\u70B9\u51FB\u6253\u5F00\u53F3\u4FA7\u680F\u64CD\u4F5C\u53F0\u3002",
      navNoSession: "\u65E0\u4F1A\u8BDD",
      navConnecting: "\u8FDE\u63A5\u4E2D\u2026",
      navOffline: "\u670D\u52A1\u672A\u8FDE\u63A5",
      sidePanel: "OpenViking",
      sidePanelDesc: "\u5F53\u524D\u5BF9\u8BDD\u7684\u540C\u6B65\u72B6\u6001\uFF0C\u4EE5\u53CA\u8BB0\u5FC6\u3001\u4EFB\u52A1\u548C\u670D\u52A1\u5065\u5EB7\u3002",
      navOverview: "OpenViking \u4F1A\u8BDD\u6982\u89C8",
      navOverviewDesc: "\u4E00\u773C\u770B\u5230\u5F85\u5904\u7406\u961F\u5217\u548C\u540C\u6B65\u8FDB\u5EA6\u3002",
      navFailedDesc: "\u8DE8\u4F1A\u8BDD\u4ECD\u5F85\u5904\u7406\u7684\u5931\u8D25\u4EFB\u52A1",
      globalTitle: "OpenViking \u603B\u89C8",
      globalDesc: "\u8DE8\u4F1A\u8BDD\u770B\u961F\u5217\u4E0E\u8BB0\u5FC6\u603B\u91CF\uFF1B\u5F53\u524D\u4F1A\u8BDD\u4FDD\u6301\u53EF\u89C1\uFF0C\u63D0\u4EA4\u7EC6\u8282\u4EA4\u7ED9\u53F3\u4FA7\u680F\u3002",
      globalSessions: "\u4F1A\u8BDD\u603B\u6570",
      globalPending: "\u5F85\u5904\u7406",
      globalRunning: "\u5904\u7406\u4E2D",
      globalMemories: "\u8BB0\u5FC6\u6761\u76EE",
      globalFailed: "\u5F85\u5904\u7406\u5931\u8D25",
      openRightPanel: "\u6253\u5F00\u53F3\u4FA7\u680F",
      currentStep: "\u5F53\u524D\u6B65\u9AA4",
      stepIdle: "\u7A7A\u95F2",
      flowTitle: "\u8BB0\u5FC6\u6D41\u6C34\u7EBF",
      flowEyebrow: "OpenViking \xB7 \u8BB0\u5FC6\u6D41\u6C34\u7EBF",
      flowSubtitle: "\u4F1A\u8BDD\u8FDB\u6765\uFF0C\u62BD\u53D6\u7279\u5F81\u3001\u5411\u91CF\u5316\u3001\u5199\u5165\u957F\u671F\u8BB0\u5FC6\uFF1B\u5904\u7406\u4E2D\u65F6\u80FD\u770B\u6E05\u5361\u5728\u54EA\u4E00\u6B65\u3002",
      flowBusy: "\u8FD0\u884C\u4E2D",
      flowStepExtract: "LLM \u63D0\u53D6",
      flowStepEmbed: "\u5411\u91CF\u5D4C\u5165",
      flowStepWrite: "\u5199\u5165\u7D22\u5F15",
      flowStepsHint: "\u5904\u7406\u4E2D\u6B65\u9AA4",
      flowStepWaiting: "\u7B49\u5F85",
      flowStepRunning: "\u8FDB\u884C\u4E2D",
      flowStepDone: "\u5B8C\u6210",
      stagePending: "\u6392\u961F\u4E2D",
      stageExtracting: "LLM \u63D0\u53D6",
      stageEmbedding: "\u5411\u91CF\u5D4C\u5165",
      stageSemantic: "\u8BED\u4E49\u7D22\u5F15",
      stageCompleted: "\u5DF2\u5B8C\u6210",
      stageFailed: "\u5931\u8D25",
      stageUnknown: "\u672A\u77E5\u6B65\u9AA4",
      sessionStatusStage: "\u5F53\u524D\u6B65\u9AA4",
      sessionStatus: "\u5F53\u524D\u4F1A\u8BDD",
      sessionStatusId: "\u4F1A\u8BDD",
      sessionStatusNone: "\u65E0\u4F1A\u8BDD",
      sessionStatusPending: "\u5F85\u63D0\u4EA4 / \u9608\u503C",
      sessionStatusCommits: "\u7D2F\u8BA1\u63D0\u4EA4",
      sessionStatusLastCommit: "\u4E0A\u6B21\u63D0\u4EA4",
      sessionStatusTask: "\u8FD0\u884C\u4E2D\u4EFB\u52A1",
      sessionStatusIdle: "\u7A7A\u95F2",
      sessionStatusProgress: "\u540C\u6B65\u8FDB\u5EA6",
      syncTitle: "\u5F53\u524D\u5BF9\u8BDD\u540C\u6B65",
      syncHint: "\u6309\u4E00\u4E0B\u5C31\u628A\u5F53\u524D\u5BF9\u8BDD\u63D0\u4EA4\u7ED9 OpenViking \u5F52\u6863\u5E76\u62BD\u53D6\u8BB0\u5FC6\u3002",
      syncCompactHint: "\u538B\u7F29\u5F53\u524D\u5BF9\u8BDD\u5E76\u628A\u8BB0\u5FC6\u63D0\u4EA4\u7ED9 OpenViking\u3002",
      syncCompact: "\u538B\u7F29\u5E76\u540C\u6B65",
      syncCompacting: "\u6B63\u5728\u538B\u7F29\u2026",
      syncWaiting: "\u7B49\u672C\u8F6E\u7ED3\u675F\u2026",
      syncCondensed: "\u538B\u7F29\u4E86 {n} \u6761\u5386\u53F2\uFF0C\u7701\u4E0B\u7EA6 {tokens} tokens",
      syncPending: "\u5F85\u63D0\u4EA4",
      syncThreshold: "\u9608\u503C",
      syncIdle: "\u5DF2\u540C\u6B65",
      syncSyncing: "\u540C\u6B65\u4E2D",
      syncFailed: "\u540C\u6B65\u5931\u8D25",
      syncCommit: "\u7ACB\u5373\u63D0\u4EA4",
      syncCommitting: "\u63D0\u4EA4\u4E2D\u2026",
      syncCommitted: "\u5DF2\u63D0\u4EA4\uFF0C\u4EFB\u52A1 {id}",
      syncQueued: "\u6392\u961F\u4E2D\u2026",
      syncExtracting: "\u6B63\u5728\u62BD\u53D6\u2026",
      syncDoneTitle: "\u63D0\u4EA4\u5B8C\u6210",
      syncMemories: "\u6761\u8BB0\u5FC6",
      syncTokens: "tokens",
      syncCancelledTitle: "\u63D0\u4EA4\u5DF2\u53D6\u6D88",
      syncFailedTitle: "\u63D0\u4EA4\u5931\u8D25",
      syncLastCommit: "\u4E0A\u6B21\u63D0\u4EA4",
      syncRecentTitle: "\u6700\u8FD1\u4E00\u6B21\u63D0\u4EA4",
      studio: "\u5DE5\u4F5C\u5BA4",
      studioLoading: "\u6B63\u5728\u52A0\u8F7D OpenViking Studio\u2026",
      studioNoUrl: "\u5148\u914D\u7F6E\u670D\u52A1\u5730\u5740\uFF0C\u624D\u80FD\u6253\u5F00\u5DE5\u4F5C\u5BA4\u3002",
      syncCommits: "\u7D2F\u8BA1\u63D0\u4EA4",
      syncNever: "\u6682\u65E0",
      sessionPanelTitle: "\u5F53\u524D\u4F1A\u8BDD",
      sessionPanelDesc: "\u538B\u7F29\u3001\u63D0\u4EA4\u4E0E\u6700\u8FD1\u4EFB\u52A1\u3002",
      syncAndCompact: "\u538B\u7F29\u5E76\u540C\u6B65",
      commitOnly: "\u4EC5\u63D0\u4EA4",
      retry: "\u91CD\u8BD5",
      pendingTokens: "\u5F85\u5904\u7406 Token",
      commits: "\u7D2F\u8BA1\u63D0\u4EA4",
      lastCommit: "\u4E0A\u6B21\u63D0\u4EA4",
      recentSessionTasks: "\u672C\u4F1A\u8BDD\u6700\u8FD1\u4EFB\u52A1",
      tasks: "\u4EFB\u52A1\u4E2D\u5FC3",
      tasksHint: "\u540E\u53F0\u4EFB\u52A1\u6982\u51B5\uFF1A\u4F1A\u8BDD\u63D0\u4EA4\u3001\u5185\u5BB9\u5199\u5165\u7B49\u6392\u961F\u4EFB\u52A1\u7684\u6267\u884C\u4E0E\u5931\u8D25\u60C5\u51B5\u3002",
      taskTotal: "\u4EFB\u52A1\u603B\u6570",
      taskActive: "\u8FDB\u884C\u4E2D",
      taskPending: "\u7B49\u5F85\u4E2D",
      taskRunning: "\u6267\u884C\u4E2D",
      taskCompleted: "\u5DF2\u5B8C\u6210",
      taskFailed: "\u5386\u53F2\u5931\u8D25\u8BB0\u5F55",
      taskUnresolved: "\u5F85\u5904\u7406\u5931\u8D25",
      taskUnresolvedHint: "\u5386\u53F2\u5931\u8D25\u8BB0\u5F55\u5305\u542B\u53EF\u80FD\u5DF2\u91CD\u8BD5\u6062\u590D\u7684\u4EFB\u52A1\uFF1B\u5F85\u5904\u7406\u5931\u8D25\u4ECD\u9700\u4FEE\u590D\u6216\u624B\u52A8\u5904\u7406\u3002",
      taskCancelled: "\u5DF2\u53D6\u6D88",
      taskLatest: "\u6700\u8FD1\u6D3B\u52A8",
      taskByStatus: "\u6309\u72B6\u6001",
      taskByType: "\u6309\u7C7B\u578B",
      taskRecent: "\u6700\u8FD1\u4EFB\u52A1",
      taskFailedTitle: "\u5386\u53F2\u5931\u8D25\u8BB0\u5F55",
      taskNoFailed: "\u6CA1\u6709\u5931\u8D25\u4EFB\u52A1",
      taskNoTasks: "\u6682\u65E0\u540E\u53F0\u4EFB\u52A1",
      taskRetry: "\u91CD\u8DD1",
      taskRepairAll: "\u4E00\u952E\u4FEE\u590D",
      taskRepairStart: "\u5F00\u59CB\u4FEE\u590D",
      taskRepairing: "\u4FEE\u590D\u4E2D\u2026",
      taskRepairHint: "\u5BF9\u53EF\u91CD\u653E\u7684\u5931\u8D25\u4EFB\u52A1\u91CD\u65B0\u63D0\u4EA4\u4F1A\u8BDD\uFF1B\u914D\u7F6E\u7C7B\u95EE\u9898\u4F1A\u7ED9\u51FA\u670D\u52A1\u7AEF\u4FEE\u590D\u5EFA\u8BAE\u3002",
      taskRepairResult: "\u4FEE\u590D\u7ED3\u679C",
      taskRepairDone: "\u5DF2\u5904\u7406",
      taskRepaired: "\u5DF2\u91CD\u8DD1",
      taskCovered: "\u5DF2\u8986\u76D6",
      taskUnfixed: "\u672A\u4FEE\u590D",
      taskNoPending: "\u65E0\u5F85\u63D0\u4EA4",
      taskActionRetried: "\u5DF2\u91CD\u65B0\u63D0\u4EA4",
      taskActionCovered: "\u5DF2\u7531\u540E\u7EED\u63D0\u4EA4\u8986\u76D6",
      taskActionEmpty: "\u6CA1\u6709\u5F85\u63D0\u4EA4\u5185\u5BB9",
      taskActionSkipped: "\u5DF2\u8DF3\u8FC7",
      taskActionUnsupported: "\u4E0D\u652F\u6301\u81EA\u52A8\u4FEE\u590D",
      taskActionMissing: "\u4EFB\u52A1\u4E0D\u5B58\u5728",
      taskCause: "\u6839\u56E0",
      taskCauseNone: "\u2014",
      taskCauseAuth: "\u9274\u6743\u5931\u8D25",
      taskCauseBudget: "\u62BD\u53D6\u8F93\u51FA\u8D85\u9650",
      taskCauseTimeout: "\u6267\u884C\u8D85\u65F6",
      taskCauseCancelled: "\u5DF2\u53D6\u6D88",
      taskCauseUnknown: "\u672A\u77E5\u9519\u8BEF",
      taskAdviceNone: "",
      taskAdviceAuth: "\u670D\u52A1\u7AEF VLM \u5BC6\u94A5\u88AB\u62D2\u7EDD\uFF1A\u5728 NAS \u7684 ov.conf \u66F4\u65B0 vlm.api_key \u540E\u91CD\u542F openviking\u3002",
      taskAdviceBudget: "\u62BD\u53D6\u8F93\u51FA\u8D85\u51FA token \u9884\u7B97\uFF1A\u63D0\u9AD8\u670D\u52A1\u7AEF vlm.max_tokens\uFF0C\u6216\u5148\u5728 DSH \u4FA7\u6536\u7A84\u6355\u83B7\u6279\u6B21\u3002",
      taskAdviceTimeout: "VLM \u8C03\u7528\u8D85\u65F6\uFF1A\u68C0\u67E5\u6A21\u578B\u670D\u52A1\u53EF\u7528\u6027\uFF0C\u6216\u63D0\u9AD8\u670D\u52A1\u7AEF vlm.timeout\u3002",
      taskAdviceCancelled: "\u4EFB\u52A1\u88AB\u53D6\u6D88\uFF1B\u786E\u8BA4\u65E0\u9700\u91CD\u8DD1\u5373\u53EF\u5FFD\u7565\u3002",
      taskAdviceUnknown: "\u672A\u8BC6\u522B\u7684\u9519\u8BEF\uFF1A\u53EF\u5148\u91CD\u8DD1\u4E00\u6B21\u5E76\u67E5\u770B\u65B0\u7684\u9519\u8BEF\u4FE1\u606F\u3002",
      settingsTitle: "\u8BBE\u7F6E",
      settingsDesc: "OpenViking \u7684\u8FDE\u63A5\u4E0E\u8BCA\u65AD\u3002\u5199\u5165\u8BB0\u5FC6\u5728\u4F1A\u8BDD\u9762\u677F\u91CC\u5B8C\u6210\uFF0C\u8FD9\u4E00\u9875\u53EA\u8BFB\u3002",
      settingsReadonly: "\u53EA\u8BFB\uFF1A\u8FD9\u91CC\u6240\u6709\u503C\u90FD\u6765\u81EA\u670D\u52A1\u7AEF\u3002\u8981\u6539\u9608\u503C\u6216\u6355\u83B7\u6A21\u5F0F\uFF0C\u9700\u8981\u5728\u670D\u52A1\u7AEF\u66F4\u65B0 ov.conf\u3002",
      testConnection: "\u6D4B\u8BD5\u8FDE\u63A5",
      testOk: "\u8FDE\u63A5\u6210\u529F",
      testFailed: "\u8FDE\u63A5\u5931\u8D25",
      connection: "\u8FDE\u63A5",
      logs: "\u65E5\u5FD7",
      settingsLogsHint: "\u65E5\u5FD7\u5728\u5BBF\u4E3B\u8FDB\u7A0B\u91CC\uFF1B\u6700\u8FD1\u7684\u5931\u8D25\u4E0E\u4EFB\u52A1\u8BE6\u60C5\u8BF7\u5230\u5DE6\u4FA7\u680F\u7684 OpenViking \u6982\u89C8\u9875\u67E5\u770B\u3002",
      notConnected: "\u672A\u8FDE\u63A5"
    };
    var ja = en;
    var es = en;
    var fr = en;
    var de = en;
    var ru = en;
    var pt = en;
    
    // ../openviking-dsh-plugin/settings/src/styles.ts
    var PAGE_CSS = `
    .ov-page {
      display: flex;
      flex-direction: column;
      gap: 16px;
      width: 100%;
      min-width: 0;
      padding: 0;
      color: var(--dsw-alias-label-primary);
      font-size: 14px;
      line-height: 1.6;
    }
    
    .ov-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    
    .ov-headerText {
      min-width: 0;
    }
    
    .ov-title {
      margin: 0;
      font-size: 20px;
      font-weight: 500;
      line-height: 28px;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-subtitle {
      margin: 4px 0 0;
      font-size: 13px;
      line-height: 20px;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
      container: ov-stack / inline-size;
    }
    
    .ov-hero {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 10px 12px;
      border: 0.5px solid var(--dsw-alias-border-l2);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-1);
    }
    
    .ov-heroTop {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    
    .ov-heroText {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    
    .ov-workspace {
      font-size: 13px;
      font-weight: 600;
      line-height: 20px;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-url {
      font-size: 12px;
      line-height: 18px;
      color: var(--dsw-alias-label-secondary);
      word-break: break-all;
    }
    
    .ov-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    
    .ov-badgeText {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    
    .ov-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    
    .ov-linkButton {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 30px;
      padding: 0 12px;
      border: 0.5px solid transparent;
      border-radius: 999px;
      background: var(--dsw-alias-button-primary-fill);
      color: var(--dsw-alias-label-primary-foreground);
      font-size: 12px;
      line-height: 18px;
      text-decoration: none;
      transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out);
    }
    
    .ov-linkButtonGhost {
      background: var(--dsw-alias-bg-layer-2);
      border-color: var(--dsw-alias-border-l2);
      color: var(--dsw-alias-label-secondary);
    }
    
    @media (hover: hover) {
      .ov-linkButton:hover {
        background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-button-primary-fill));
      }
    
      .ov-linkButtonGhost:hover {
        background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-3));
      }
    }
    
    .ov-linkButton:focus-visible {
      outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
      outline-offset: 1px;
    }
    
    .ov-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    
    .ov-card {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 10px 12px;
      border: 0.5px solid var(--dsw-alias-border-l2);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-1);
    }
    
    .ov-cardTitle {
      font-size: 13px;
      font-weight: 600;
      line-height: 20px;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-cardValue {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-cardHint {
      font-size: 12px;
      line-height: 18px;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    
    .ov-stat {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 6px 8px;
      border: 0.5px solid var(--dsw-alias-border-l2);
      border-radius: var(--dsw-radius-sm, 8px);
      background: var(--dsw-alias-bg-layer-2);
    }
    
    .ov-statValue {
      font-size: 20px;
      font-weight: 600;
      line-height: 26px;
      font-variant-numeric: tabular-nums;
      text-align: center;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-statLabel {
      font-size: 11px;
      font-weight: 600;
      line-height: 16px;
      color: var(--dsw-alias-label-secondary);
    }
    
    @container ov-stack (width <= 700px) {
      .ov-stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    
    @container ov-stack (width <= 560px) {
      .ov-cards {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    
    .ov-panel {
      padding: 10px 12px;
      border: 0.5px solid var(--dsw-alias-border-l2);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-1);
    }
    
    .ov-panelTitle {
      margin: 0 0 8px;
      font-size: 13px;
      font-weight: 600;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    
    .ov-listSpaced {
      gap: 8px;
      margin-top: 8px;
    }
    
    .ov-listItem {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
      padding: 6px 0;
      border-bottom: 0.5px solid var(--dsw-alias-border-l2);
      font-size: 13px;
    }
    
    .ov-listItem:last-child {
      border-bottom: none;
    }
    
    /* \u5931\u8D25\u4EFB\u52A1\u884C\uFF1Aov-listItem \u662F\u5355\u884C\u4E24\u7AEF\u5BF9\u9F50\uFF0C\u8FD9\u91CC\u8981\u300C\u7C7B\u578B+\u6839\u56E0\u300D\u4E00\u884C\u3001\u5EFA\u8BAE\u4E0E\u9519\u8BEF\u53E6\u8D77\u3002 */
    .ov-failedItem {
      flex-direction: column;
      align-items: stretch;
      gap: 4px;
      padding: 8px 0;
    }
    
    .ov-failedItemHead {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
    }
    
    .ov-listLabel {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-listLabelText {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .ov-listValue {
      flex: none;
      color: var(--dsw-alias-label-secondary);
      font-variant-numeric: tabular-nums;
    }
    
    .ov-ellipsis {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .ov-empty,
    .ov-loading {
      padding: 8px 0;
      font-size: 13px;
      color: var(--dsw-alias-label-tertiary);
    }
    
    .ov-error {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border: 0.5px solid var(--dsw-alias-state-error-primary);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-hint {
      margin: 8px 0 0;
      font-size: 12px;
      color: var(--dsw-alias-label-tertiary);
    }
    
    .ov-hintFlush {
      margin-top: 0;
    }
    
    .ov-panelHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-width: 0;
    }
    
    .ov-panelHeader .ov-panelTitle {
      margin-bottom: 0;
    }
    
    .ov-badgesSpaced {
      margin: 8px 0 4px;
    }
    
    .ov-errorInline {
      margin: 8px 0 0;
    }
    
    .ov-listValue.ov-ellipsis {
      flex: 1 1 auto;
      min-width: 0;
      text-align: right;
    }
    
    .ov-repairBox {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    
    .ov-repairText {
      min-width: 0;
      flex: 1 1 320px;
    }
    
    .ov-repairActions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      flex-wrap: wrap;
      flex: none;
    }
    
    /* \u9876\u680F\u82AF\u7247\uFF1A\u53EA\u8BFB\u72B6\u6001 + \u6253\u5F00\u53F3\u4FA7\u680F\u3002 */
    .ov-topChip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 180px;
      height: 24px;
      box-sizing: border-box;
      padding: 0 8px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--dsw-alias-label-secondary);
      font: inherit;
      font-size: 12px;
      line-height: 16px;
      white-space: nowrap;
      cursor: pointer;
      transition: background-color var(--ds-transition-duration, 0.2s) ease-in-out;
    }
    
    .ov-topChip:hover:not(:disabled) {
      background: var(--dsw-alias-interactive-bg-hover);
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-topChip:disabled {
      cursor: default;
      opacity: 0.6;
    }
    
    .ov-topChipText {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    /* \u72B6\u6001\u5706\u70B9\uFF1A\u989C\u8272\u53EA\u7531 tone \u51B3\u5B9A\uFF0C\u53D6\u4E3B\u9898\u91CC\u7684\u72B6\u6001\u8272\u3002 */
    .ov-topChip-dot {
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--ov-topChip-color, var(--dsw-alias-label-secondary));
    }
    
    .ov-topChip-tone-idle {
      --ov-topChip-color: var(--dsw-alias-state-success-primary);
    }
    
    .ov-topChip-tone-pending {
      --ov-topChip-color: var(--dsw-alias-state-warn-primary);
    }
    
    .ov-topChip-tone-running {
      --ov-topChip-color: var(--dsw-alias-brand-primary-new-colorprimary-new-color);
    }
    
    .ov-topChip-tone-error {
      --ov-topChip-color: var(--dsw-alias-label-danger);
    }
    
    .ov-topChip:focus-visible {
      outline: 2px solid var(--dsw-alias-border-focused);
      outline-offset: 2px;
    }
    
    /* ===================== \u53F3\u4FA7\u680F\u300COpenViking\u300D\u6807\uFFFD?===================== */
    
    /* \u9762\u677F\u5916\u58F3\uFF1A\u6491\u6EE1 main / \u53F3\u680F\uFF0C\u5185\u5BB9\u533A\u81EA\u5DF1\u6EDA\u52A8\u3002 */
    .ovside-panel {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      min-height: 0;
      box-sizing: border-box;
    }
    
    /* \u53F3\u4FA7\u680F\u6807\u7B7E\u6807\u9898\uFF08\u6807\u7B7E\u9875\u9876\u90E8\u90A3\u4E00\u884C\uFF09\uFFFD?*/
    .ovside-tabTitle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font: inherit;
      font-weight: 500;
    }
    
    /* ===================== \u5DE6\u4FA7\u680F\u300COpenViking \u4F1A\u8BDD\u6982\u89C8\uFFFD?===================== */
    
    .ovnav-icon {
      position: relative;
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      line-height: 0;
      vertical-align: middle;
    }
    
    /* \u884C\u5C3E\u5931\u8D25\u6570\uFF1A\u8D70\u5B98\u65B9 sidebar.panellist.trailing \u63D2\u69FD\uFF0C\u53F3\u5BF9\u9F50\uFF0C\u4E0D\u538B\u56FE\u6807\u3002 */
    .ovnav-count {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      min-width: 12px;
      color: var(--dsw-alias-label-tertiary);
      font-variant-numeric: tabular-nums;
    }
    
    /* \u5931\u8D25\u6570\u7528\u5371\u9669\u8272\uFF0C\u548C\u9876\u680F error tone \u5BF9\u9F50\u3002 */
    .ovnav-countError {
      color: var(--dsw-alias-label-danger, #cf222e);
    }
    
    .ov-overview {
      --ov-pulse-accent: var(--dsw-alias-state-business-primary, #8b5cf6);
      --ov-pulse-line: color-mix(in srgb, var(--ov-pulse-accent) 22%, var(--dsw-alias-border-l2));
      gap: 10px;
      padding: 16px;
      overflow-y: auto;
      color: var(--dsw-alias-label-primary);
      font-size: 14px;
      line-height: 1.6;
    }
    
    /* ===================== \u6982\u89C8\u9875\u5934\u5E26\uFF08\u5BF9\u9F50 dsh-context\u300C\u591A Agent \u7F16\u961F\u300D\u9875\uFF09 ===================== */
    
    /* \u7709\u6807 + \u6807\u9898\uFF08\u5E26\u4FE1\u53F7\u6761\u4E0E\u8FDE\u63A5\u80F6\u56CA\uFF09+ \u526F\u6807\u9898\uFF0C\u53F3\u4FA7\u56DB\u683C\u6307\u6807\uFF0C\u5237\u65B0\u538B\u5728\u6307\u6807\u4E0B\u65B9\u3002
     * \u5E95\u8272\u662F\u767D\u5361\u4E0A\u53E0\u4E00\u5C42\u6781\u6DE1\u7684\u7D2B/\u54C1\u724C\u53CC\u8272\u6E10\u53D8\uFF0C\u5916\u52A0\u4E00\u5C42\u540C\u8272\u7CFB\u6295\u5F71\uFF0C\u4E0D\u505A\u91CD\u63CF\u8FB9\u3002 */
    .ov-pulseHeader {
      display: grid;
      grid-template-columns: minmax(210px, 1fr) auto;
      gap: 10px 20px;
      padding: 15px 16px 13px;
      overflow: hidden;
      border: 1px solid var(--ov-pulse-line);
      border-radius: 14px;
      background-color: var(--dsw-alias-bg-layer-1);
      background-image:
        radial-gradient(circle at 8% 0%, color-mix(in srgb, var(--ov-pulse-accent) 14%, transparent), transparent 42%),
        linear-gradient(
          115deg,
          color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 5%, transparent),
          transparent 55%
        );
      box-shadow: 0 8px 28px color-mix(in srgb, var(--ov-pulse-accent) 7%, transparent);
      box-sizing: border-box;
    }
    
    .ov-pulseHeading {
      min-width: 0;
    }
    
    .ov-pulseEyebrow {
      color: var(--ov-pulse-accent);
      letter-spacing: 0.18em;
      font-size: 10px;
      font-weight: 750;
      line-height: 14px;
      text-transform: uppercase;
    }
    
    .ov-pulseTitleRow {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      margin-top: 3px;
    }
    
    /* \u6807\u9898\u65C1\u7684\u4E09\u6839\u5C0F\u4FE1\u53F7\u6761\uFF1A\u7EAF\u88C5\u9970\uFF0C\u8868\u8FBE\u300C\u8FD9\u6761\u6D41\u6C34\u7EBF\u5728\u52A8\u300D\u3002 */
    .ov-pulseBeacon {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;
      height: 16px;
      flex: none;
    }
    
    .ov-pulseBeacon i {
      width: 3px;
      border-radius: 1px;
      background: color-mix(in srgb, var(--ov-pulse-accent) 75%, transparent);
      animation: ov-pulse-beacon 1.4s ease-in-out infinite;
    }
    
    .ov-pulseBeacon i:nth-child(1) {
      height: 8px;
      animation-delay: 0s;
    }
    
    .ov-pulseBeacon i:nth-child(2) {
      height: 12px;
      animation-delay: 0.18s;
    }
    
    .ov-pulseBeacon i:nth-child(3) {
      height: 16px;
      animation-delay: 0.36s;
    }
    
    .ov-pulseBadge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex: none;
      height: 20px;
      padding: 0 7px;
      border: 1px solid color-mix(in srgb, var(--ov-pulse-accent) 26%, var(--dsw-alias-border-l2));
      border-radius: 999px;
      background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 62%, transparent);
      color: var(--dsw-alias-label-secondary);
      font-size: 10px;
      font-weight: 650;
      line-height: 18px;
      white-space: nowrap;
    }
    
    .ov-pulseBadgeDot {
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--dsw-alias-label-tertiary);
    }
    
    .ov-pulseBadge[data-state='ok'] .ov-pulseBadgeDot {
      background: var(--dsw-alias-state-success-primary, #1f883d);
    }
    
    .ov-pulseBadge[data-state='warn'] .ov-pulseBadgeDot {
      background: var(--dsw-alias-state-warn-primary, #bf8700);
    }
    
    .ov-pulseSubtitle {
      margin-top: 4px;
      max-width: 520px;
    }
    
    .ov-pulseStats {
      display: grid;
      grid-template-columns: repeat(4, minmax(62px, 1fr));
      align-self: start;
      gap: 6px;
      min-width: 0;
    }
    
    .ov-pulseStat {
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
      padding: 7px 9px 6px;
      border: 1px solid color-mix(in srgb, var(--ov-pulse-accent) 13%, var(--dsw-alias-border-l2));
      border-radius: 9px;
      background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent);
      box-sizing: border-box;
    }
    
    .ov-pulseStatLabel {
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--dsw-alias-label-secondary);
      font-size: 10px;
      line-height: 14px;
    }
    
    .ov-pulseStatValue {
      color: var(--dsw-alias-label-primary);
      font-size: 18px;
      font-weight: 650;
      line-height: 24px;
      font-variant-numeric: tabular-nums;
    }
    
    .ov-pulseActions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      grid-column: 2;
    }
    
    @keyframes ov-pulse-beacon {
      0%,
      100% {
        opacity: 0.35;
      }
      50% {
        opacity: 1;
      }
    }
    
    /* ===================== \u6982\u89C8\u9875\u300C\u8BB0\u5FC6\u6D41\u6C34\u7EBF\u300D ===================== */
    
    /* \u4F1A\u8BDD\u603B\u6570 \u2192 \u5F85\u5904\u7406 \u2192 \u5904\u7406\u4E2D \u2192 \u8BB0\u5FC6\u6761\u76EE\uFF1A\u4E00\u6761\u6A2A\u5411\u94FE\u8DEF\u3002
     * \u8FDE\u7EBF\u5728\u5FD9\u65F6\u8DD1\u5149\u70B9\u3001\u7A7A\u95F2\u65F6\u662F\u865A\u7EBF\uFF1B\u300C\u5904\u7406\u4E2D\u300D\u662F\u94FE\u8DEF\u91CC\u552F\u4E00\u4F1A\u547C\u5438\u7684\u8282\u70B9\uFF0C
     * \u5B83\u811A\u4E0B\u518D\u62C9\u4E00\u6761\u601D\u7EF4\u5BFC\u56FE\u5206\u652F\uFF0C\u628A\u4E09\u6B65\u4F5C\u4E3A\u5B69\u5B50\u6302\u5728\u4E3B\u5E72\u53F3\u4FA7\u3002
     * \u52A8\u6548\u53EA\u7528 transform/opacity/box-shadow\uFF0C\u907F\u514D\u89E6\u53D1\u91CD\u6392\uFF1Breduced-motion \u4E0B\u5168\u90E8\u9759\u6B62\u3002 */
    /* \u5361\u7247\u672C\u4F53\uFF1A\u4E0E\u300C\u7F16\u961F\u300D\u9875\u7684\u5361\u7247\u540C\u8BED\u6C47\u2014\u2014\u767D\u5361\u30011px \u63CF\u8FB9\u3001\u8F7B\u5FAE\u6295\u5F71\u300112px \u5706\u89D2\u3002 */
    .ov-flow {
      --ov-flow-accent: var(--ov-pulse-accent, var(--dsw-alias-state-business-primary, #8b5cf6));
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px 14px 12px;
      border: 1px solid var(--dsw-alias-border-l2);
      border-radius: 12px;
      background: var(--dsw-alias-bg-layer-1);
      box-shadow: 0 1px 2px color-mix(in srgb, var(--color-neutral-500, #6e7781) 8%, transparent);
      box-sizing: border-box;
    }
    
    /* \u5361\u5934\uFF1A\u56FE\u6807\u65B9\u5757 + \u6807\u9898/\u526F\u6807\u9898 + \u53F3\u4FA7\u8FD0\u884C\u80F6\u56CA\u3002 */
    .ov-flowHead {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
    }
    
    /* \u56FE\u6807\uFF1A\u4E09\u4E2A\u5C0F\u5706\u70B9\u7EC4\u6210\u7684\u300C\u8282\u70B9\u56FE\u300D\u793A\u610F\uFF0C\u5E95\u8272\u53D6\u9875\u5934\u540C\u6B3E\u54C1\u724C\u6DE1\u8272\u3002 */
    .ov-flowIcon {
      position: relative;
      flex: none;
      width: 18px;
      height: 18px;
      margin-top: 1px;
      border: 0.5px solid color-mix(in srgb, var(--ov-flow-accent) 32%, transparent);
      border-radius: 5px;
      background: color-mix(in srgb, var(--ov-flow-accent) 12%, transparent);
    }
    
    .ov-flowIcon i {
      position: absolute;
      width: 3px;
      height: 3px;
      border-radius: 50%;
      background: color-mix(in srgb, var(--ov-flow-accent) 88%, transparent);
    }
    
    .ov-flowIcon i:nth-child(1) {
      top: 4px;
      left: 4px;
    }
    
    .ov-flowIcon i:nth-child(2) {
      top: 4px;
      right: 4px;
    }
    
    .ov-flowIcon i:nth-child(3) {
      bottom: 4px;
      left: 50%;
      margin-left: -1.5px;
    }
    
    .ov-flowText {
      min-width: 0;
    }
    
    .ov-flowTitle {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--dsw-alias-label-primary);
      font-size: 13px;
      font-weight: 600;
      line-height: 18px;
    }
    
    .ov-flowSubtitle {
      margin-top: 1px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--dsw-alias-label-tertiary);
      font-size: 11px;
      line-height: 15px;
    }
    
    /* \u8FD0\u884C\u80F6\u56CA\uFF1A\u628A\u300C\u7A7A\u95F2 / \u8FD0\u884C\u4E2D \xB7 \u9636\u6BB5\u300D\u538B\u8FDB\u4E00\u679A\u5C0F\u80F6\u56CA\uFF0C\u548C\u7F16\u961F\u9875\u7684\u7B5B\u9009 chip \u540C\u5F62\u3002 */
    .ov-flowChip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex: none;
      max-width: 46%;
      height: 22px;
      margin-left: auto;
      padding: 0 8px;
      border: 1px solid color-mix(in srgb, var(--ov-pulse-line, var(--dsw-alias-border-l2)) 90%, transparent);
      border-radius: 999px;
      background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 72%, transparent);
      box-sizing: border-box;
    }
    
    /* \u56FE\u4F8B\uFF1A\u7B49\u5F85 / \u8FDB\u884C\u4E2D / \u5B8C\u6210 \u4E09\u5757\u8272\u6807 + \u4E00\u6761\u8FDE\u7EBF\u793A\u610F\u3002 */
    .ov-flowLegend {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 14px;
      color: var(--dsw-alias-label-secondary);
      font-size: 11px;
      line-height: 15px;
    }
    
    .ov-flowLegendItem {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    
    .ov-flowLegendItem i {
      width: 8px;
      height: 8px;
      border-radius: 2px;
      background: var(--dsw-alias-border-l2);
    }
    
    .ov-flowLegendItem[data-tone='active'] i {
      background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
    }
    
    .ov-flowLegendItem[data-tone='done'] i {
      background: var(--dsw-alias-state-success-primary, #1f883d);
    }
    
    .ov-flowLegendEdge b {
      width: 18px;
      height: 2px;
      border-radius: 1px;
      background: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 32%, transparent);
    }
    
    /* \u753B\u5E03\uFF1A\u6574\u6761\u6D41\u7A0B\u753B\u5728\u8FD9\u5757\u6D45\u8272\u5E95\u677F\u4E0A\uFF1B\u7A84\u4E86\u5C31\u6A2A\u5411\u6EDA\u52A8\uFF0C\u65B9\u5757\u4E0D\u7F29\u5C0F\u3001\u4E0D\u6362\u884C\u3002 */
    .ov-flowCanvas {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 14px 12px 10px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: 10px;
      background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 62%, transparent);
      overflow-x: auto;
      overflow-y: hidden;
      box-sizing: border-box;
    }
    
    /* \u5934\u90E8\u53F3\u4E0A\uFF1A\u7A7A\u95F2\u8BF4\u300C\u7A7A\u95F2\u300D\uFF0C\u5FD9\u65F6\u8BF4\u300C\u8FD0\u884C\u4E2D \xB7 \u5F53\u524D\u9636\u6BB5\u300D\u2014\u2014\u6700\u9700\u8981\u7684\u4FE1\u606F\u653E\u5728\u6700\u9760\u524D\uFFFD?*/
    .ov-flowTone {
      display: block;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-size: 11px;
      line-height: 16px;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-flowToneDot {
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--dsw-alias-border-l3, #8b949e);
    }
    
    .ov-flow[data-ov-flow='busy'] .ov-flowChip {
      border-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 32%, transparent);
      background: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 7%, transparent);
    }
    
    .ov-flow[data-ov-flow='busy'] .ov-flowTone {
      color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
    }
    
    .ov-flow[data-ov-flow='busy'] .ov-flowToneDot {
      background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
      animation: ov-flow-pulse 1.6s ease-in-out infinite;
    }
    
    /* \u6D41\u7A0B\u8F68\u9053\uFF1A\u4E03\u4E2A\u65B9\u5757\u5E76\u6392\uFF0C\u65B9\u5757\u4E4B\u95F4\u7528\u7BAD\u5934\u8FDE\u8D77\u6765\u3002 */
    .ov-flowTrack {
      display: flex;
      align-items: stretch;
      min-width: 0;
    }
    
    /* \u65B9\u5757\uFF1A\u8BA1\u6570\u65B9\u5757\u663E\u793A\u5927\u6570\u5B57\uFF0C\u5DE5\u4F4D\u65B9\u5757\u663E\u793A\u72B6\u6001\uFF1B\u4E03\u4E2A\u4E00\u6837\u5927\uFF0C\u6CBF\u8F68\u9053\u5747\u5206\u3002 */
    .ov-flowBox {
      --ov-box-hue: var(--dsw-alias-label-secondary);
      position: relative;
      flex: 1 1 0;
      min-width: 96px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px 12px 9px;
      border: 1px solid var(--dsw-alias-border-l2);
      border-top: 2px solid color-mix(in srgb, var(--ov-box-hue) 70%, var(--dsw-alias-border-l2));
      border-radius: 12px;
      background-color: var(--dsw-alias-bg-layer-1);
      background-image: linear-gradient(125deg, color-mix(in srgb, var(--ov-box-hue) 9%, transparent), transparent 62%);
      box-shadow: 0 1px 2px color-mix(in srgb, var(--color-neutral-500, #6e7781) 8%, transparent);
      box-sizing: border-box;
      transition:
        border-color 0.2s var(--ds-ease-in-out, ease-in-out),
        box-shadow 0.2s var(--ds-ease-in-out, ease-in-out);
    }
    
    /* \u6BCF\u6761\u8272\u5E26\u8BF4\u660E\u8FD9\u5757\u5728\u94FE\u8DEF\u91CC\u662F\u4EC0\u4E48\uFF1A\u4F1A\u8BDD=\u7D2B\u3001\u5F85\u5904\u7406=\u7425\u73C0\u3001\u5904\u7406\u4E2D\u4E0E\u5411\u91CF=\u54C1\u724C\u84DD\u3001
     * LLM \u63D0\u53D6=\u7D2B\u3001\u5199\u5165\u4E0E\u8BB0\u5FC6=\u7EFF\u3002 */
    .ov-flowBox[data-key='sessions'],
    .ov-flowBox[data-key='extract'] {
      --ov-box-hue: var(--dsw-alias-state-business-primary, #8b5cf6);
    }
    
    .ov-flowBox[data-key='pending'] {
      --ov-box-hue: var(--dsw-alias-state-warn-primary, #bf8700);
    }
    
    .ov-flowBox[data-key='running'],
    .ov-flowBox[data-key='embed'] {
      --ov-box-hue: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
    }
    
    .ov-flowBox[data-key='write'],
    .ov-flowBox[data-key='memories'] {
      --ov-box-hue: var(--dsw-alias-state-success-primary, #1f883d);
    }
    
    /* \u72B6\u6001\u5706\u70B9\uFF1A\u7B49\u5F85=\u7070\u865A\u7EBF\u7A7A\u5FC3\uFF0C\u8FDB\u884C\u4E2D=\u54C1\u724C\u8272\u5B9E\u5FC3\u547C\u5438\uFF0C\u5B8C\u6210=\u6210\u529F\u7EFF\u5B9E\u5FC3\u3002 */
    .ov-flowBoxDot {
      flex: none;
      width: 7px;
      height: 7px;
      margin-bottom: 3px;
      border: 1px dashed var(--dsw-alias-border-l3, #8b949e);
      border-radius: 50%;
      background: transparent;
    }
    
    .ov-flowBoxLabel {
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-size: 12px;
      line-height: 16px;
      font-weight: 500;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-flowBoxValue {
      margin-top: auto;
      font-size: 24px;
      font-weight: 650;
      line-height: 30px;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-primary);
    }
    
    /* \u5DE5\u4F4D\u7684\u300C\u503C\u300D\u662F\u72B6\u6001\u6587\u6848\uFF0C\u6BD4\u8BA1\u6570\u5C0F\u4E00\u53F7\u3002 */
    .ov-flowBox[data-role='step'] .ov-flowBoxValue {
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      color: var(--dsw-alias-label-secondary);
    }
    
    /* \u8FDB\u884C\u4E2D\uFF1A\u54C1\u724C\u8272\u63CF\u8FB9 + \u547C\u5438\uFF0C\u5706\u70B9\u70B9\u4EAE\u3002 */
    .ov-flowBox[data-state='active'] {
      border-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 45%, transparent);
      border-top-color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
      background-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 5%, var(--dsw-alias-bg-layer-1));
      animation: ov-flow-breathe 2.4s ease-in-out infinite;
    }
    
    .ov-flowBox[data-state='active'] .ov-flowBoxDot {
      border-style: solid;
      border-color: transparent;
      background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
      animation: ov-flow-pulse 1.6s ease-in-out infinite;
    }
    
    .ov-flowBox[data-state='active'] .ov-flowBoxLabel {
      font-weight: 600;
      color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
    }
    
    .ov-flowBox[data-state='active'] .ov-flowBoxValue {
      color: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
    }
    
    /* \u5B8C\u6210\uFF1A\u7EFF\u70B9 + \u7EFF\u5B57\u3002 */
    .ov-flowBox[data-state='done'] {
      border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #1f883d) 30%, var(--dsw-alias-border-l2));
    }
    
    .ov-flowBox[data-state='done'] .ov-flowBoxDot {
      border-style: solid;
      border-color: transparent;
      background: var(--dsw-alias-state-success-primary, #1f883d);
    }
    
    .ov-flowBox[data-state='done'] .ov-flowBoxValue {
      color: var(--dsw-alias-state-success-primary, #1f883d);
    }
    
    /* \u8BA1\u6570\u91CC\u7684\u300C\u5904\u7406\u4E2D\u300D\uFF1A\u6570\u5B57\u65B9\u5757\u4E5F\u5728\u8DD1\u65F6\u70B9\u4EAE\u5706\u70B9\uFF0C\u4F46\u4E0D\u547C\u5438\uFF0C\u514D\u5F97\u548C\u5DE5\u4F4D\u62A2\u620F\u3002 */
    .ov-flowBox[data-active='true'] .ov-flowBoxDot {
      border-style: solid;
      border-color: transparent;
      background: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da);
      animation: ov-flow-pulse 1.6s ease-in-out infinite;
    }
    
    /* \u7BAD\u5934\uFF1A\u7A7A\u95F2\u7070\u865A\u7EBF\uFF0C\u5FD9\u65F6\u54C1\u724C\u8272\u5B9E\u7EBF\uFF0C\u7BAD\u5934\u4E09\u89D2\u8DDF\u7740\u53D8\u8272\u3002 */
    .ov-flowArrow {
      position: relative;
      flex: 0 0 18px;
      min-width: 18px;
      align-self: center;
      height: 10px;
    }
    
    .ov-flowArrow::before {
      content: '';
      position: absolute;
      left: 1px;
      right: 7px;
      top: 50%;
      margin-top: -0.5px;
      border-top: 1px dashed color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 28%, var(--dsw-alias-border-l2));
    }
    
    .ov-flowArrow::after {
      content: '';
      position: absolute;
      right: 1px;
      top: 50%;
      margin-top: -3px;
      width: 0;
      height: 0;
      border-left: 5px solid color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 40%, var(--dsw-alias-border-l2));
      border-top: 3px solid transparent;
      border-bottom: 3px solid transparent;
    }
    
    .ov-flow[data-ov-flow='busy'] .ov-flowArrow::before {
      border-top-style: solid;
      border-top-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 50%, transparent);
    }
    
    .ov-flow[data-ov-flow='busy'] .ov-flowArrow::after {
      border-left-color: color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 55%, transparent);
    }
    
    .ov-flowMeta {
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      font-size: 11px;
      line-height: 15px;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-tertiary);
    }
    
    @keyframes ov-flow-pulse {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.35;
      }
    }
    
    @keyframes ov-flow-breathe {
      0%,
      100% {
        box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 20%, transparent);
      }
      50% {
        box-shadow: 0 0 0 6px color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #0969da) 0%, transparent);
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .ov-pulseBeacon i,
      .ov-flowToneDot,
      .ov-flowBoxDot,
      .ov-flowBox[data-state='active'] {
        animation: none;
      }
    
      .ov-flowBox,
      .ov-flowBoxDot,
      .ov-flowArrow::before,
      .ov-flowArrow::after {
        transition: none;
      }
    }
    
    @media (max-width: 620px) {
      /* \u7A84\u5C4F\uFF1A\u9875\u5934\u6539\u5355\u5217\uFF0C\u6307\u6807\u4E24\u884C\u4E24\u5217\uFF1B\u8F68\u9053\u6A2A\u5411\u6EDA\u52A8\uFF0C\u65B9\u5757\u4E0E\u7BAD\u5934\u7565\u6536\u7D27\u3002 */
      .ov-pulseHeader {
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }
    
      .ov-pulseStats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    
      .ov-pulseActions {
        grid-column: 1;
        justify-content: flex-start;
      }
    
      .ov-flowBox {
        min-width: 88px;
        padding: 9px 10px 8px;
      }
    
      .ov-flowBoxValue {
        font-size: 20px;
        line-height: 26px;
      }
    
      .ov-flowArrow {
        flex-basis: 14px;
        min-width: 14px;
      }
    }
    
    .ovstudio {
      position: relative;
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      /* \u5FC5\u987B\u7528\u786E\u5B9A\u9AD8\u5EA6\u800C\u4E0D\u662F min-height\uFF1AChrome \u91CC\u5217\u5411 flex \u5BB9\u5668\u53EA\u6709\u5728\u9AD8\u5EA6\u786E\u5B9A\u65F6
         \u624D\u4F1A\u628A\u5269\u4F59\u7A7A\u95F4\u5206\u7ED9 flex \u5B50\u9879\uFF1B\u53EA\u5199 min-height \u53EA\u4F1A\u628A\u5BB9\u5668\u6491\u9AD8\uFF0Ciframe \u4ECD\u505C\u5728
         \u9ED8\u8BA4\u7684 150px\uFF0CStudio \u9996\u9875\u88AB\u88C1\u6389\u4E00\u534A\u3002 */
      height: 560px;
      min-height: 560px;
      overflow: hidden;
      border: 1px solid var(--dsw-alias-border-l2);
      border-radius: 12px;
      background: var(--dsw-alias-bg-layer-1);
    }
    
    body:not([data-ds-dark-theme]) .ovstudio {
      box-shadow: var(--dsw-shadow-lv1), var(--dsw-shadow-lv1-blur);
    }
    
    .ovstudio-frame {
      width: 100%;
      height: 100%;
      min-height: 0;
      flex: 1 1 auto;
      border: 0;
      border-radius: 12px;
      background: transparent;
    }
    
    .ovstudio-loading {
      position: absolute;
      inset: 0;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--dsw-alias-label-tertiary);
      font-size: 12px;
      pointer-events: none;
    }
    
    /* ---- \u8FDB\u5EA6\u539F\u8BED\uFF08Task 5\uFF09\uFF1A\u9876\u90E8\u82AF\u7247 / \u53F3\u4FA7\u4F1A\u8BDD\u9762\u677F / \u5DE6\u4FA7\u5168\u5C40\u9875\u5171\u7528 ---- */
    /* \u53EA\u65B0\u589E\u672C\u6BB5\u9009\u62E9\u5668\uFF0C\u4E0D\u8986\u76D6\u5DF2\u6709\u7684 .ov-* \u89C4\u5219\u3002\u989C\u8272\u53EA\u7528 --dsw-alias-* \u4EE4\u724C\u3002 */
    .ov-meter {
      display: flex;
      flex: 1 1 auto;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
      max-width: 100%;
      color: var(--dsw-alias-label-secondary);
      font-size: 11px;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
    }
    
    .ov-meterLabel,
    .ov-meterText {
      flex: none;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-meterText {
      white-space: nowrap;
    }
    
    .ov-meterTrack {
      position: relative;
      flex: 1 1 96px;
      min-width: 48px;
      max-width: 100%;
      height: 5px;
      overflow: hidden;
      border-radius: 2px;
      background: color-mix(in srgb, var(--dsw-alias-border-l3) 60%, transparent);
    }
    
    .ov-meterFill {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      border-radius: 2px;
      background: var(--dsw-alias-state-business-primary);
      transition: width 0.28s ease-in-out;
    }
    
    /* \u8272\u8C03\uFF1Aidle \u7EFF\u3001pending \u9EC4\u3001running \u84DD\u3001error \u7EA2\uFF0C\u548C\u72B6\u6001\u70B9\u4FDD\u6301\u4E00\u81F4\u3002 */
    .ov-meter[data-tone='idle'] .ov-meterFill {
      background: var(--dsw-alias-state-success-primary);
    }
    
    .ov-meter[data-tone='pending'] .ov-meterFill {
      background: var(--dsw-alias-state-warn-primary);
    }
    
    .ov-meter[data-tone='running'] .ov-meterFill {
      background: var(--dsw-alias-state-business-primary);
    }
    
    .ov-meter[data-tone='error'] .ov-meterFill {
      background: var(--dsw-alias-state-error-primary);
    }
    
    /* \u9608\u503C\u672A\u77E5\uFF1A\u6CA1\u6709\u8F68\u9053\uFF0C\u6570\u5B57\u7528\u6B21\u8981\u8272\uFF0C\u4E0D\u6697\u793A\u4EFB\u4F55\u767E\u5206\u6BD4\u3002 */
    .ov-meter[data-ov-meter='unknown'] .ov-meterText {
      color: var(--dsw-alias-label-tertiary);
    }
    
    .ov-meter[data-compact='true'] {
      gap: 4px;
      font-size: 10px;
    }
    
    .ov-meter[data-compact='true'] .ov-meterTrack {
      flex-basis: 72px;
      height: 4px;
    }
    
    .ov-stageTrail {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      min-width: 0;
      max-width: 100%;
      color: var(--dsw-alias-label-secondary);
      font-size: 11px;
      line-height: 1.2;
    }
    
    .ov-stageTrailStep {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      color: var(--dsw-alias-label-tertiary);
    }
    
    .ov-stageTrailStep[data-state='done'] {
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-stageTrailStep[data-state='active'] {
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-stageTrailDot {
      flex: none;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--dsw-alias-border-l3);
    }
    
    .ov-stageTrailStep[data-state='done'] .ov-stageTrailDot {
      background: var(--dsw-alias-state-success-primary);
    }
    
    .ov-stageTrailStep[data-state='active'] .ov-stageTrailDot {
      background: var(--dsw-alias-state-business-primary);
      animation: ov-stage-trail-pulse 1.4s ease-in-out infinite;
    }
    
    .ov-stageTrailStep[data-state='waiting'] .ov-stageTrailDot {
      background: var(--dsw-alias-border-l3);
    }
    
    /* \u6B65\u4E0E\u6B65\u4E4B\u95F4\u7684\u7BAD\u5934\u7528\u4F2A\u5143\u7D20\u753B\uFF0C\u4E0D\u989D\u5916\u5360 DOM\u3002 */
    .ov-stageTrailStep + .ov-stageTrailStep::before {
      content: '\u2192';
      color: var(--dsw-alias-label-tertiary);
    }
    
    .ov-stageTrail[data-compact='true'] {
      gap: 4px;
      font-size: 10px;
    }
    
    @keyframes ov-stage-trail-pulse {
      0%,
      100% {
        opacity: 1;
      }
    
      50% {
        opacity: 0.35;
      }
    }
    
    .ov-statusDot {
      display: inline-block;
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--dsw-alias-label-tertiary);
    }
    
    .ov-statusDot[data-ov-status-dot='idle'] {
      background: var(--dsw-alias-state-success-primary);
    }
    
    .ov-statusDot[data-ov-status-dot='pending'] {
      background: var(--dsw-alias-state-warn-primary);
    }
    
    .ov-statusDot[data-ov-status-dot='running'] {
      background: var(--dsw-alias-state-business-primary);
    }
    
    .ov-statusDot[data-ov-status-dot='error'] {
      background: var(--dsw-alias-state-error-primary);
    }
    
    .ov-statusDotPulse {
      animation: ov-status-dot-pulse 1.4s ease-in-out infinite;
    }
    
    @keyframes ov-status-dot-pulse {
      0%,
      100% {
        opacity: 1;
      }
    
      50% {
        opacity: 0.35;
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .ov-meterFill {
        transition: none;
      }
    
      .ov-stageTrailStep[data-state='active'] .ov-stageTrailDot,
      .ov-statusDotPulse {
        animation: none;
      }
    }
    
    /* ---- \u4F1A\u8BDD\u64CD\u4F5C\u53F0\uFF08A \u65B9\u6848 \xB7 \u53F3\u4FA7\u7A84\u680F\uFF0CTask 7\uFF09 ---- */
    
    .ov-sessionPanel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 12px;
      color: var(--dsw-alias-label-primary);
      font-family: var(--font-sans);
    }
    
    .ov-sessionPanelHead {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    
    .ov-sessionPanelHeadText {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    
    .ov-sessionPanelTitle {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.4;
    }
    
    .ov-sessionPanelId {
      margin: 0;
      overflow: hidden;
      color: var(--dsw-alias-label-tertiary);
      font-size: 11px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .ov-sessionMeta {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      margin: 0;
      color: var(--dsw-alias-label-secondary);
      font-size: 11px;
    }
    
    .ov-sessionMetaRow {
      display: flex;
      gap: 6px;
      min-width: 0;
    }
    
    .ov-sessionMetaRow dt,
    .ov-sessionMetaRow dd {
      margin: 0;
    }
    
    .ov-sessionMetaRow dd {
      color: var(--dsw-alias-label-primary);
      font-variant-numeric: tabular-nums;
    }
    
    .ov-sessionError {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 8px;
      border-radius: var(--dsw-radius-sm, 6px);
      background: var(--dsw-alias-bg-layer-2);
      color: var(--dsw-alias-state-error-primary);
      font-size: 11px;
    }
    
    .ov-sessionErrorText {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .ov-sessionActions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    
    .ov-sessionRecent {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 8px;
      border-top: 1px solid var(--dsw-alias-border-l1);
    }
    
    .ov-sessionRecentTitle {
      margin: 0;
      color: var(--dsw-alias-label-secondary);
      font-size: 11px;
      font-weight: 600;
    }
    
    .ov-sessionRecentItem {
      display: flex;
      gap: 8px;
      min-width: 0;
      color: var(--dsw-alias-label-tertiary);
      font-size: 11px;
    }
    
    .ov-sessionRecentItem span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .ov-sessionRecentItem span:first-child {
      color: var(--dsw-alias-label-primary);
    }
    
    /* \u5DE6\u4FA7\u680F\u5168\u5C40\u9875\uFF1A\u9875\u5934 + KPI + \u5F53\u524D\u4F1A\u8BDD\u901F\u89C8 + \u6D41\u6C34\u7EBF + \u72B6\u6001\u5B50\u9875\u3002
     * \u684C\u9762\u7AEF\u94FA\u6EE1 main\uFF1B\u7A84\u5C4F\uFF08\u5206\u680F\u6536\u8D77\uFF09\u65F6\u540C\u4E00\u5957 DOM \u81EA\u52A8\u6362\u884C\uFF0C\u4E0D\u505A\u7B2C\u4E8C\u5957\u5E03\u5C40\u3002 */
    .ov-global {
      display: flex;
      flex-direction: column;
      gap: 16px;
      width: 100%;
      min-width: 0;
      /* \u5141\u8BB8\u5728 .ovside-panel\uFF08height:100%\uFF09\u91CC\u6536\u7F29\uFF0C\u5E76\u5728\u5185\u5BB9\u8D85\u9AD8\u65F6\u81EA\u5DF1\u6EDA\u52A8\uFF1B
         \u5426\u5219 Studio \u8FD9\u7C7B\u56FA\u5B9A\u9AD8\u5EA6\u7684\u5185\u5BB9\u4F1A\u88AB\u5BBF\u4E3B\u76F4\u63A5\u88C1\u6389\u4E14\u6EDA\u4E0D\u51FA\u6765\u3002 */
      min-height: 0;
      padding: 20px 24px 32px;
      color: var(--dsw-alias-label-primary);
      font-size: 14px;
      line-height: 1.6;
      overflow-x: hidden;
      overflow-y: auto;
    }
    
    .ov-globalHeader {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    
    .ov-globalHeading {
      min-width: 0;
    }
    
    .ov-globalTitleRow {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 4px;
    }
    
    .ov-globalKpi {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
      gap: 8px;
    }
    
    .ov-kpi {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      padding: 10px 12px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-1);
    }
    
    .ov-kpiValue {
      font-size: 22px;
      font-weight: 600;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-kpiLabel {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--dsw-alias-label-tertiary);
      font-size: 11px;
    }
    
    .ov-sessionMini {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
      padding: 12px 14px;
      border: 1px solid var(--dsw-alias-border-l1);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-1);
    }
    
    .ov-sessionMiniHead {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    
    .ov-sessionMiniTitle {
      color: var(--dsw-alias-label-primary);
      font-size: 13px;
      font-weight: 600;
    }
    
    .ov-sessionMiniId {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--dsw-alias-label-tertiary);
      font-family: var(--dsw-font-mono);
      font-size: 11px;
    }
    
    .ov-sessionMiniActions {
      display: flex;
      justify-content: flex-end;
      gap: 6px;
    }
    
    .ov-globalView {
      min-width: 0;
    }
    
    @media (max-width: 720px) {
      .ov-global {
        padding: 16px 16px 24px;
      }
    }
    
    .ov-settings {
      gap: 14px;
    }
    
    .ov-settingBlock {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px;
      border: 1px solid var(--dsw-alias-border-l2);
      border-radius: var(--dsw-radius-md, 12px);
      background: var(--dsw-alias-bg-layer-1);
    }
    
    .ov-settingTitle {
      margin: 0;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      color: var(--dsw-alias-label-primary);
    }
    
    .ov-settingActions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
    }
    
    /* \u300C\u6D4B\u8BD5\u8FDE\u63A5\u300D\u7684\u7ED3\u679C\u884C\uFF1A\u6CA1\u6709\u5B83\uFF0C\u6309\u94AE\u70B9\u5B8C\u770B\u4E0D\u51FA\u6210\u529F\u8FD8\u662F\u5931\u8D25\u3002 */
    .ov-testResult {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      font-size: 12px;
      color: var(--dsw-alias-label-secondary);
    }
    
    .ov-testResult[data-ov-test-result='failed'] {
      color: var(--dsw-alias-label-danger, var(--dsw-alias-label-secondary));
    }
    
    .ov-settingsReadonly {
      color: var(--dsw-alias-label-tertiary);
    }
    `;
    
    // ../openviking-dsh-plugin/settings/src/ovFormat.ts
    function commitPhase(status) {
      const value = String(status ?? "").toLowerCase();
      if (value === "completed" || value === "succeeded" || value === "success") return "done";
      if (value === "failed" || value === "error") return "failed";
      if (value === "cancelled" || value === "canceled") return "cancelled";
      if (value === "running" || value === "processing") return "running";
      return "queued";
    }
    function commitFinished(phase) {
      return phase === "done" || phase === "failed" || phase === "cancelled";
    }
    function causeLabel(cause, t) {
      switch (cause) {
        case "auth":
          return t("taskCauseAuth");
        case "budget":
          return t("taskCauseBudget");
        case "timeout":
          return t("taskCauseTimeout");
        case "cancelled":
          return t("taskCauseCancelled");
        case "unknown":
          return t("taskCauseUnknown");
        default:
          return t("taskCauseNone");
      }
    }
    function causeAdvice(cause, t) {
      switch (cause) {
        case "auth":
          return t("taskAdviceAuth");
        case "budget":
          return t("taskAdviceBudget");
        case "timeout":
          return t("taskAdviceTimeout");
        case "cancelled":
          return t("taskAdviceCancelled");
        case "unknown":
          return t("taskAdviceUnknown");
        default:
          return t("taskAdviceNone");
      }
    }
    function syncTone(state) {
      if (state === null || state === void 0) return "idle";
      if (state.ok === false) return "error";
      if (state.runningTask) return "running";
      if (state.lastTask?.status === "failed") return "error";
      const pending = Number(state.pendingTokens ?? 0);
      const threshold = Number(state.threshold ?? 0);
      if (threshold > 0 && pending >= threshold) return "pending";
      return "idle";
    }
    function formatTokensShort(value) {
      if (!Number.isFinite(value) || value <= 0) return "0";
      if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
      if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
      return String(Math.round(value));
    }
    function syncLabel(tone, state, t) {
      if (tone === "running") return t("syncSyncing");
      if (tone === "error") return t("syncFailed");
      if (tone === "pending") return `${t("syncPending")} ${formatTokensShort(Number(state?.pendingTokens ?? 0))}`;
      return t("syncIdle");
    }
    function pickError(input) {
      for (const value of [input.actionError, input.pollError, input.lastTaskError, input.stateError]) {
        const text = String(value ?? "").trim();
        if (text !== "") return text;
      }
      return "";
    }
    function unresolvedFailureCount(counts) {
      const raw = counts?.unresolved;
      if (raw !== void 0 && raw !== null && Number.isFinite(Number(raw))) return Math.max(0, Number(raw));
      const failed = Number(counts?.failed ?? 0);
      return Number.isFinite(failed) ? Math.max(0, failed) : 0;
    }
    function taskDispositionLabel(disposition, t) {
      switch (disposition) {
        case "covered":
          return t("taskCovered");
        case "empty":
          return t("taskNoPending");
        default:
          return t("taskUnresolved");
      }
    }
    function flowStepOf(stage) {
      const key = String(stage ?? "").trim().toLowerCase();
      if (key === "extracting" || key === "extract" || key === "llm") return "extract";
      if (key === "embedding" || key === "embed" || key === "vector") return "embed";
      if (key === "semantic") return "write";
      return null;
    }
    var FLOW_STEP_ORDER = ["extract", "embed", "write"];
    function stageText(stage, t) {
      const key = String(stage ?? "").trim().toLowerCase();
      if (key === "") return t("stageUnknown");
      if (key === "pending" || key === "queued") return t("stagePending");
      if (key === "extracting" || key === "extract" || key === "llm") return t("stageExtracting");
      if (key === "embedding" || key === "embed" || key === "vector") return t("stageEmbedding");
      if (key === "semantic") return t("stageSemantic");
      if (key === "completed" || key === "done") return t("stageCompleted");
      if (key === "failed") return t("stageFailed");
      return key;
    }
    
    // ../openviking-dsh-plugin/settings/src/progress.tsx
    var React = require("react");
    var import_jsx_runtime = require("react/jsx-runtime");
    var FLOW_STEP_LABELS = {
      extract: "flowStepExtract",
      embed: "flowStepEmbed",
      write: "flowStepWrite"
    };
    function OvMeter({ pending, threshold, tone = "idle", label, compact = false }) {
      const pendingValue = Number.isFinite(Number(pending)) ? Number(pending) : 0;
      const thresholdValue = Number.isFinite(Number(threshold)) ? Number(threshold) : 0;
      const hasLabel = label !== void 0 && label !== "";
      if (!(thresholdValue > 0)) {
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "ov-meter", "data-ov-meter": "unknown", "data-tone": tone, "data-compact": compact ? "true" : void 0, children: [
          hasLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-meterLabel", children: label }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-meterText", children: formatTokensShort(pendingValue) })
        ] });
      }
      const ratio = Math.max(0, Math.min(100, Math.round(pendingValue / thresholdValue * 100)));
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "span",
        {
          className: "ov-meter",
          "data-ov-meter": "ratio",
          "data-tone": tone,
          "data-compact": compact ? "true" : void 0,
          role: "progressbar",
          "aria-valuemin": "0",
          "aria-valuemax": "100",
          "aria-valuenow": ratio,
          "aria-label": label,
          children: [
            hasLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-meterLabel", children: label }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-meterTrack", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-meterFill", style: { width: `${ratio}%` } }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-meterText", children: `${formatTokensShort(pendingValue)} / ${formatTokensShort(thresholdValue)}` })
          ]
        }
      );
    }
    function OvStageTrail({ stage, running = false, t, compact = false }) {
      const activeStep = running ? flowStepOf(stage) : null;
      const activeIndex = activeStep === null ? -1 : FLOW_STEP_ORDER.indexOf(activeStep);
      const unknown = running && activeStep === null;
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "div",
        {
          className: "ov-stageTrail",
          "data-ov-stage-trail": "openviking",
          "data-unknown": unknown ? "true" : void 0,
          "data-compact": compact ? "true" : void 0,
          role: "status",
          "aria-busy": running ? "true" : "false",
          children: FLOW_STEP_ORDER.map((step, index) => {
            const state = activeIndex < 0 ? "waiting" : index < activeIndex ? "done" : index === activeIndex ? "active" : "waiting";
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "ov-stageTrailStep", "data-step": step, "data-state": state, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-stageTrailDot", "aria-hidden": "true" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ov-stageTrailLabel", children: t(FLOW_STEP_LABELS[step]) })
            ] }, step);
          })
        }
      );
    }
    function OvStatusDot({ tone, pulse = false }) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-ov-status-dot": tone, "aria-hidden": "true", className: pulse ? "ov-statusDot ov-statusDotPulse" : "ov-statusDot" });
    }
    
    // ../openviking-dsh-plugin/settings/src/ovStore.ts
    var import_react = require("react");
    var EMPTY = Object.freeze({ status: null, error: "", loading: false, updatedAt: 0, revision: 0 });
    var EMPTY_SESSION = Object.freeze({
      sessionId: "",
      phase: "idle",
      state: null,
      progress: null,
      taskId: "",
      action: null,
      lastAction: null,
      busy: false,
      compacting: false,
      actionError: "",
      pollError: "",
      error: "",
      updatedAt: 0,
      revision: 0
    });
    var REAL_SCHEDULER = {
      setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
      clearInterval: (handle) => globalThis.clearInterval(handle)
    };
    var REAL_VISIBILITY = typeof document !== "undefined" ? document : null;
    function createOvStore(options = {}) {
      const scheduler = options.scheduler ?? REAL_SCHEDULER;
      const visibility = options.visibility ?? REAL_VISIBILITY;
      let ctx = null;
      let snapshot = EMPTY;
      const listeners = /* @__PURE__ */ new Set();
      const sessions = /* @__PURE__ */ new Map();
      const idleSessionSnapshots = /* @__PURE__ */ new Map();
      let refs = 0;
      let timer = null;
      let inFlight = null;
      let trailing = false;
      let disposed = false;
      let seq = 0;
      let visibilityBound = false;
      const emit = (next) => {
        snapshot = Object.freeze({ ...next, revision: next.revision + 1 });
        for (const listener of [...listeners]) listener();
      };
      const clearTimer = () => {
        if (timer !== null) {
          scheduler.clearInterval(timer);
          timer = null;
        }
      };
      const retime = () => {
        clearTimer();
        if (disposed || refs === 0 || visibility?.hidden === true) return;
        timer = scheduler.setInterval(() => void refreshStatus(), 15e3);
      };
      const refreshStatus = (opts = {}) => {
        if (!ctx || disposed) return Promise.resolve();
        if (inFlight) {
          if (opts.force) trailing = true;
          return inFlight;
        }
        const current = ++seq;
        emit({ ...snapshot, loading: true });
        const request = (async () => {
          try {
            const result = await ctx.connection.rpc.call("/api", "openviking/status", {});
            if (current !== seq || disposed) return;
            if (result?.ok === false) {
              emit({ ...snapshot, loading: false, error: String(result?.error?.message ?? "error"), updatedAt: Date.now() });
            } else {
              emit({
                ...snapshot,
                status: result?.value ?? result,
                loading: false,
                error: "",
                updatedAt: Date.now()
              });
            }
          } catch (cause) {
            if (current === seq && !disposed) {
              emit({ ...snapshot, loading: false, error: String(cause?.message ?? cause), updatedAt: Date.now() });
            }
          }
        })();
        inFlight = request;
        void request.finally(() => {
          if (current !== seq) return;
          inFlight = null;
          retime();
          if (trailing) {
            trailing = false;
            void refreshStatus();
          }
        });
        return request;
      };
      const idleSession = (id) => {
        const cached = idleSessionSnapshots.get(id);
        if (cached) return cached;
        const frozen = Object.freeze({ ...EMPTY_SESSION, sessionId: id });
        idleSessionSnapshots.set(id, frozen);
        return frozen;
      };
      const deriveSessionError = (state) => {
        if (state.actionError !== "") return state.actionError;
        if (state.pollError !== "") return state.pollError;
        const lastTask = state.state?.lastTask;
        const lastError = String(lastTask?.error ?? lastTask?.cause ?? "").replace(/^Error:\s*/, "").trim();
        if (lastError !== "") return lastError;
        return String(state.state?.error ?? "").trim();
      };
      const ensureSession = (id) => {
        const existing = sessions.get(id);
        if (existing) return existing;
        const entry = {
          id,
          snapshot: idleSession(id),
          listeners: /* @__PURE__ */ new Set(),
          refs: 0,
          timer: null,
          inFlight: null,
          epoch: 0,
          seq: 0,
          taskTimer: null,
          taskInFlight: null,
          taskSeq: 0,
          trailing: false
        };
        sessions.set(id, entry);
        return entry;
      };
      const patchSession = (entry, patch) => {
        if (sessions.get(entry.id) !== entry) return;
        const merged = { ...entry.snapshot, ...patch };
        const next = Object.freeze({
          ...merged,
          error: deriveSessionError(merged),
          revision: entry.snapshot.revision + 1
        });
        entry.snapshot = next;
        for (const listener of [...entry.listeners]) listener();
      };
      const clearSessionTimer = (entry) => {
        if (entry.timer !== null) {
          scheduler.clearInterval(entry.timer);
          entry.timer = null;
        }
      };
      const isTerminalPhase = (progress) => progress !== null && commitFinished(progress.phase);
      const clearTaskTimer = (entry) => {
        if (entry.taskTimer !== null) {
          scheduler.clearInterval(entry.taskTimer);
          entry.taskTimer = null;
        }
      };
      const stopTaskPoll = (entry) => {
        clearTaskTimer(entry);
        entry.taskSeq += 1;
        entry.taskInFlight = null;
      };
      const desiredSessionDelay = (entry) => {
        const { busy, state } = entry.snapshot;
        const phase = state?.sync?.phase;
        return busy || state?.runningTask != null || phase === "compacting" || phase === "committing" ? 1500 : 1e4;
      };
      const retimeSession = (entry) => {
        clearSessionTimer(entry);
        if (disposed || entry.refs === 0 || visibility?.hidden === true) return;
        entry.timer = scheduler.setInterval(() => void refreshSession(entry.id), desiredSessionDelay(entry));
      };
      const progressFrom = (taskId) => ({
        taskId,
        phase: "queued",
        status: "queued",
        stage: "",
        error: "",
        cause: "",
        durationSeconds: null,
        totalTokens: 0,
        memoriesWritten: 0,
        memoriesEdited: 0,
        memoriesDeleted: 0
      });
      const startTaskPoll = (entry) => {
        stopTaskPoll(entry);
        if (disposed || entry.refs === 0 || visibility?.hidden === true) return;
        if (!entry.snapshot.progress || isTerminalPhase(entry.snapshot.progress)) return;
        const tick = () => void tickTask(entry);
        tick();
        entry.taskTimer = scheduler.setInterval(tick, 1500);
      };
      const tickTask = (entry) => {
        if (entry.taskInFlight) return;
        const taskId = entry.snapshot.taskId;
        if (taskId === "" || disposed || entry.refs === 0 || visibility?.hidden === true) {
          clearTaskTimer(entry);
          return;
        }
        const epoch = entry.epoch;
        const series = entry.taskSeq;
        const stillCurrent = () => epoch === entry.epoch && series === entry.taskSeq && entry.refs > 0 && !disposed && sessions.get(entry.id) === entry;
        const request = (async () => {
          try {
            const result = await ctx.connection.rpc.call("/api", "openviking/session", { action: "task", taskId });
            if (!stillCurrent()) return;
            if (result?.ok === false || result?.value?.ok === false) {
              const message = result?.ok === false ? String(result?.error?.message ?? "error") : String(result?.value?.error ?? "error");
              const prev2 = entry.snapshot.progress ?? progressFrom(taskId);
              patchSession(entry, { progress: { ...prev2, phase: "failed", error: message } });
              stopTaskPoll(entry);
              return;
            }
            const value = result?.value ?? result;
            const phase = commitPhase(String(value?.status ?? ""));
            const seconds = Number(value?.durationSeconds ?? 0);
            const prev = entry.snapshot.progress ?? progressFrom(taskId);
            patchSession(entry, {
              progress: {
                ...prev,
                phase,
                status: String(value?.status ?? ""),
                stage: String(value?.stage ?? ""),
                error: String(value?.error ?? ""),
                cause: String(value?.cause ?? ""),
                durationSeconds: Number.isFinite(seconds) && seconds > 0 ? seconds : prev.durationSeconds,
                totalTokens: Number(value?.totalTokens ?? 0),
                memoriesWritten: Number(value?.memoriesWritten ?? 0),
                memoriesEdited: Number(value?.memoriesEdited ?? 0),
                memoriesDeleted: Number(value?.memoriesDeleted ?? 0)
              }
            });
            if (commitFinished(phase)) {
              stopTaskPoll(entry);
              await refreshSession(entry.id, { force: true });
            }
          } catch (cause) {
            if (!stillCurrent()) return;
            const prev = entry.snapshot.progress ?? progressFrom(taskId);
            patchSession(entry, { progress: { ...prev, phase: "failed", error: String(cause?.message ?? cause) } });
            stopTaskPoll(entry);
          }
        })();
        entry.taskInFlight = request;
        void request.finally(() => {
          if (entry.taskInFlight === request) entry.taskInFlight = null;
        });
      };
      const refreshSession = (id, opts = {}) => {
        if (!ctx || disposed || typeof id !== "string" || id === "") return Promise.resolve();
        const entry = ensureSession(id);
        if (entry.inFlight) {
          if (opts.force === true) entry.trailing = true;
          return entry.inFlight;
        }
        const epoch = entry.epoch;
        const current = ++entry.seq;
        const stillCurrent = () => entry.epoch === epoch && entry.seq === current && entry.refs > 0 && !disposed && sessions.get(id) === entry;
        if (entry.snapshot.state === null) patchSession(entry, { phase: "loading" });
        const request = (async () => {
          try {
            const result = await ctx.connection.rpc.call("/api", "openviking/session", { action: "status", sessionId: id });
            if (!stillCurrent()) return;
            if (result?.ok === false) {
              patchSession(entry, {
                phase: entry.snapshot.state === null ? "error" : "ready",
                pollError: String(result?.error?.message ?? "error"),
                updatedAt: Date.now()
              });
              return;
            }
            patchSession(entry, {
              phase: "ready",
              state: result?.value ?? result,
              pollError: "",
              updatedAt: Date.now()
            });
          } catch (cause) {
            if (!stillCurrent()) return;
            patchSession(entry, {
              phase: entry.snapshot.state === null ? "error" : "ready",
              pollError: String(cause?.message ?? cause),
              updatedAt: Date.now()
            });
          }
        })();
        entry.inFlight = request;
        void request.finally(() => {
          if (entry.epoch !== epoch || entry.seq !== current) return;
          entry.inFlight = null;
          retimeSession(entry);
          if (entry.trailing) {
            entry.trailing = false;
            void refreshSession(id);
          }
        });
        return request;
      };
      const gateAction = (id) => {
        if (typeof id !== "string" || id === "") return { entry: null, blocked: { ok: false, reason: "no-session" } };
        if (disposed || !ctx) return { entry: null, blocked: { ok: false, reason: "disposed" } };
        const entry = ensureSession(id);
        if (entry.snapshot.action !== null) return { entry: null, blocked: { ok: false, reason: "busy", ignored: true } };
        if (entry.snapshot.progress !== null && !isTerminalPhase(entry.snapshot.progress)) {
          return { entry: null, blocked: { ok: false, reason: "busy", ignored: true } };
        }
        return { entry, blocked: null };
      };
      const actionErrorMessage = (result) => {
        if (result?.ok === false) return String(result?.error?.message ?? "error");
        return String((result?.value ?? result)?.error ?? "error");
      };
      const commit = async (id) => {
        const gate = gateAction(id);
        if (gate.blocked) return gate.blocked;
        const entry = gate.entry;
        patchSession(entry, {
          action: "commit",
          busy: true,
          compacting: false,
          lastAction: "commit",
          actionError: "",
          progress: null,
          taskId: ""
        });
        retimeSession(entry);
        try {
          const result = await ctx.connection.rpc.call("/api", "openviking/session", { action: "commit", sessionId: id });
          const value = result?.value ?? result;
          if (result?.ok === false || value?.ok === false) {
            const message = actionErrorMessage(result);
            patchSession(entry, { actionError: message, action: null, busy: false });
            retimeSession(entry);
            return { ok: false, reason: "error", error: message };
          }
          const taskId = String(value?.taskId ?? "");
          patchSession(entry, { taskId, action: null, busy: false, actionError: "" });
          if (taskId !== "") patchSession(entry, { progress: progressFrom(taskId) });
          retimeSession(entry);
          await refreshSession(id, { force: true });
          if (taskId !== "") startTaskPoll(entry);
          return { ok: true, taskId };
        } catch (cause) {
          const message = String(cause?.message ?? cause);
          patchSession(entry, { actionError: message, action: null, busy: false });
          retimeSession(entry);
          return { ok: false, reason: "error", error: message };
        }
      };
      const sync = async (id) => {
        const gate = gateAction(id);
        if (gate.blocked) return gate.blocked;
        const entry = gate.entry;
        patchSession(entry, { action: "sync", busy: true, compacting: true, lastAction: "sync", actionError: "" });
        retimeSession(entry);
        try {
          const result = await ctx.connection.rpc.call("/api", "openviking/session", { action: "sync", sessionId: id });
          const value = result?.value ?? result;
          if (result?.ok === false || value?.ok === false) {
            const message = actionErrorMessage(result);
            patchSession(entry, { actionError: message });
            return { ok: false, reason: "error", error: message };
          }
          await refreshSession(id, { force: true });
          return { ok: true };
        } catch (cause) {
          const message = String(cause?.message ?? cause);
          patchSession(entry, { actionError: message });
          return { ok: false, reason: "error", error: message };
        } finally {
          patchSession(entry, { action: null, busy: false, compacting: false });
          retimeSession(entry);
        }
      };
      const retry = async (id) => {
        if (typeof id !== "string" || id === "") return { ok: false, reason: "no-session" };
        if (disposed || !ctx) return { ok: false, reason: "disposed" };
        const entry = ensureSession(id);
        const progress = entry.snapshot.progress;
        if (entry.snapshot.lastAction === "commit" || entry.snapshot.actionError === "" && progress !== null && progress.phase === "failed") {
          return commit(id);
        }
        return sync(id);
      };
      const clearActionError = (id) => {
        if (typeof id !== "string" || id === "") return;
        const entry = sessions.get(id);
        if (!entry || entry.snapshot.actionError === "") return;
        patchSession(entry, { actionError: "" });
      };
      const subscribeSession = (id, listener) => {
        if (typeof id !== "string" || id === "") return () => {
        };
        const entry = ensureSession(id);
        entry.listeners.add(listener);
        const first = entry.refs === 0;
        entry.refs += 1;
        if (first) {
          void refreshSession(id);
          retimeSession(entry);
          if (entry.snapshot.progress !== null && !isTerminalPhase(entry.snapshot.progress)) startTaskPoll(entry);
        }
        return () => {
          if (!entry.listeners.delete(listener)) return;
          entry.refs = Math.max(0, entry.refs - 1);
          if (entry.refs > 0) return;
          entry.epoch += 1;
          entry.inFlight = null;
          entry.trailing = false;
          clearSessionTimer(entry);
          stopTaskPoll(entry);
        };
      };
      const getSessionSnapshot = (id) => {
        if (typeof id !== "string" || id === "") return EMPTY_SESSION;
        return sessions.get(id)?.snapshot ?? idleSession(id);
      };
      const subscribe = (listener) => {
        listeners.add(listener);
        if (refs === 0) {
          refs = 1;
          void refreshStatus();
          retime();
        } else refs += 1;
        return () => {
          listeners.delete(listener);
          refs = Math.max(0, refs - 1);
          if (refs === 0) clearTimer();
        };
      };
      const onVisibility = () => {
        if (disposed) return;
        if (visibility?.hidden === true) {
          clearTimer();
          for (const entry of sessions.values()) {
            clearSessionTimer(entry);
            stopTaskPoll(entry);
          }
          return;
        }
        if (refs > 0) {
          void refreshStatus();
          retime();
        }
        for (const entry of sessions.values()) {
          if (entry.refs === 0) continue;
          void refreshSession(entry.id);
          retimeSession(entry);
          if (entry.snapshot.progress !== null && !isTerminalPhase(entry.snapshot.progress)) startTaskPoll(entry);
        }
      };
      const store = {
        attach(next) {
          ctx = next;
          disposed = false;
          seq += 1;
          clearTimer();
          inFlight = null;
          trailing = false;
          for (const entry of sessions.values()) {
            clearSessionTimer(entry);
            stopTaskPoll(entry);
            entry.epoch += 1;
            entry.inFlight = null;
            entry.trailing = false;
            entry.listeners.clear();
            entry.refs = 0;
          }
          sessions.clear();
          idleSessionSnapshots.clear();
          snapshot = EMPTY;
          if (!visibilityBound && visibility) {
            visibility.addEventListener("visibilitychange", onVisibility);
            visibilityBound = true;
          }
          emit(snapshot);
          if (refs > 0) {
            void refreshStatus();
            retime();
          }
        },
        dispose() {
          disposed = true;
          seq += 1;
          clearTimer();
          inFlight = null;
          trailing = false;
          for (const entry of sessions.values()) {
            clearSessionTimer(entry);
            stopTaskPoll(entry);
            entry.epoch += 1;
            entry.inFlight = null;
            entry.trailing = false;
            entry.listeners.clear();
            entry.refs = 0;
          }
          sessions.clear();
          idleSessionSnapshots.clear();
          snapshot = EMPTY;
          if (visibilityBound && visibility) {
            visibility.removeEventListener("visibilitychange", onVisibility);
            visibilityBound = false;
          }
          listeners.clear();
          refs = 0;
          ctx = null;
        },
        getSnapshot: () => snapshot,
        subscribe,
        refreshStatus,
        subscribeSession,
        getSessionSnapshot,
        refreshSession,
        commit,
        sync,
        retry,
        clearActionError
      };
      return store;
    }
    var ovStore = createOvStore();
    function useOvStore(enabled = true) {
      const subscribeToStore = enabled ? ovStore.subscribe : () => () => {
      };
      const getSnapshot = enabled ? ovStore.getSnapshot : () => EMPTY;
      return (0, import_react.useSyncExternalStore)(subscribeToStore, getSnapshot, getSnapshot);
    }
    function useSessionSync(sessionId) {
      const hasSession = typeof sessionId === "string" && sessionId !== "";
      const subscribeToSession = (0, import_react.useCallback)(
        (listener) => hasSession ? ovStore.subscribeSession(sessionId, listener) : () => {
        },
        [hasSession, sessionId]
      );
      const getSnapshot = (0, import_react.useCallback)(
        () => hasSession ? ovStore.getSessionSnapshot(sessionId) : EMPTY_SESSION,
        [hasSession, sessionId]
      );
      return (0, import_react.useSyncExternalStore)(subscribeToSession, getSnapshot, getSnapshot);
    }
    
    // ../openviking-dsh-plugin/settings/src/host-entry.js
    var import_jsx_runtime2 = require("react/jsx-runtime");
    var settingsInject = ["@deepseek-ai/dsh-client-locale", "@deepseek-ai/dsh-client-connection", "@deepseek-ai/dsh-client-ui-conversation", "@deepseek-ai/dsh-client-ui-renderer", "@deepseek-ai/dsh-client-ui-sidebar", "@deepseek-ai/dsh-client-ui-sidebar-right", "@deepseek-ai/dsh-client-ui-layout", "@deepseek-ai/dsh-client-ui-session"];
    var NS = "settings.openviking";
    var REPAIR_ENDPOINT = "openviking/tasks/repair";
    var SYNC_ENDPOINT = "openviking/session";
    function applySettings(ctx) {
      ovStore.attach(ctx);
      ctx.effect(() => () => ovStore.dispose(), "openviking-settings: store");
      const t = ctx.locale.bind(NS);
      const report = {
        module: "loaded",
        hasSlots: typeof ctx?.slots?.inject === "function",
        hasConnection: typeof ctx?.connection?.rpc?.call === "function"
      };
      const diag = () => {
        try {
          void Promise.resolve(ctx.connection.rpc.call("/api", SYNC_ENDPOINT, { action: "diag", ...report })).catch(() => {
          });
        } catch {
        }
      };
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }),
        "openviking-settings: dictionaries"
      );
      ctx.effect(
        () => {
          const disposer = ctx.slots.inject("conversation.session.header.utilities", () => {
            report.chipInjected = true;
            const dispose = ctx.slots.register(
              {
                name: "conversation.session.header.utilities",
                id: "ovsync",
                order: 10
              },
              (props) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(TopStatusChip, { ctx, t, sessionId: props?.sessionId })
            );
            report.chipRegistered = true;
            diag();
            return dispose;
          });
          report.chipInjectCalled = true;
          diag();
          return disposer;
        },
        "openviking-settings: sync chip"
      );
      const RIGHT_TAB_ID = "openviking";
      ctx.effect(
        () => {
          report.rightTabRegistered = true;
          diag();
          return ctx.sidebarRightTabs.register({
            id: RIGHT_TAB_ID,
            kind: "openviking",
            priority: "builtin",
            title: () => t("sidePanel"),
            guide: [
              {
                id: "open",
                order: 20,
                title: () => t("sidePanel"),
                description: () => t("sidePanelDesc"),
                icon: OpenVikingIcon
              }
            ]
          });
        },
        "openviking-settings: right tab type"
      );
      ctx.effect(
        () => ctx.slots.inject("sidebar.right.pane.tab", () => {
          report.rightTabBodyRegistered = true;
          diag();
          return ctx.slots.register(
            { name: "sidebar.right.pane.tab", key: RIGHT_TAB_ID, locale: NS },
            (props) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SessionPanel, { ctx, t, sessionId: props?.sessionId })
          );
        }),
        "openviking-settings: right tab body"
      );
      ctx.effect(
        () => ctx.slots.inject(
          "sidebar.right.pane.tab.title",
          () => ctx.slots.register(
            { name: "sidebar.right.pane.tab.title", key: RIGHT_TAB_ID, locale: NS },
            () => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ovside-tabTitle", children: t("sidePanel") })
          )
        ),
        "openviking-settings: right tab title"
      );
      const LEFT_PANEL_ID = "openviking";
      ctx.effect(
        () => ctx.slots.inject("main", () => {
          report.mainRegistered = true;
          diag();
          return ctx.slots.register(
            { name: "main", key: LEFT_PANEL_ID, locale: NS },
            (props) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(GlobalPage, { ctx, t, sessionId: props?.sessionId })
          );
        }),
        "openviking-settings: main panel"
      );
      ctx.effect(
        () => ctx.slots.inject(
          "sidebar.panellist",
          () => ctx.slots.register(
            { name: "sidebar.panellist", id: LEFT_PANEL_ID, order: 30, locale: NS, label: () => t("navOverview") },
            (props) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OpenVikingNavIcon, { size: props?.size, active: props?.active })
          )
        ),
        "openviking-settings: sidebar entry"
      );
      ctx.effect(
        () => ctx.slots.inject(
          "sidebar.panellist.trailing",
          () => ctx.slots.register(
            { name: "sidebar.panellist.trailing", id: LEFT_PANEL_ID, locale: NS },
            (props) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OpenVikingNavCount, { t, wide: props?.wide })
          )
        ),
        "openviking-settings: sidebar entry trailing"
      );
      ctx.effect(
        () => ctx.slots.inject(
          "settings.section",
          () => ctx.slots.register(
            {
              name: "settings.section",
              id: "openviking",
              order: 60,
              label: () => t("nav"),
              locale: NS
            },
            createSection(ctx, t)
          )
        ),
        "openviking-settings: section"
      );
      ctx.effect(
        () => ctx.slots.inject(
          "settings.section.icon",
          () => ctx.slots.register(
            {
              name: "settings.section.icon",
              id: "openviking",
              locale: NS
            },
            OpenVikingIcon
          )
        ),
        "openviking-settings: section icon"
      );
    }
    var OV_MARK_MICRO = "M19 84H31L70 16.45H65.5ZM37 84 76 16.45V84Z";
    var OV_MARK_SMALL = "M20.5 84H31L70 16.45H67ZM37 84 76 16.45V84Z";
    var OV_MARK_MASTER = "M22 84H31L70 16.45H68.5ZM37 84 76 16.45V84Z";
    function openVikingMarkPath(size) {
      if (size <= 23) return OV_MARK_MICRO;
      if (size < 64) return OV_MARK_SMALL;
      return OV_MARK_MASTER;
    }
    function OpenVikingLogo({ size = 18, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { className, width: size, height: size, viewBox: "0 0 100 100", fill: "currentColor", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: openVikingMarkPath(size) }) });
    }
    function OpenVikingIcon({ size = 16, className }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OpenVikingLogo, { size, className });
    }
    function openOvPanel(ctx) {
      const right = ctx?.sidebarRight;
      if (!right || typeof right.openTab !== "function") return false;
      const attempt = () => {
        try {
          right.openTab("openviking");
          return true;
        } catch {
          return false;
        }
      };
      if (attempt()) return true;
      const layout = ctx?.layout;
      if (!layout || typeof layout.selectPanel !== "function") return false;
      try {
        layout.selectPanel(null);
      } catch {
        return false;
      }
      let tries = 0;
      const timer = globalThis.setInterval(() => {
        tries += 1;
        if (attempt() || tries >= 20) globalThis.clearInterval(timer);
      }, 100);
      return true;
    }
    function TopStatusChip({ ctx, t, sessionId: sessionIdProp }) {
      useStyle();
      const current = useCurrentSessionId(ctx);
      const sessionId = sessionIdProp ?? current;
      const hasSession = typeof sessionId === "string" && sessionId !== "";
      const session = useSessionSync(hasSession ? sessionId : void 0);
      const global = useOvStore(!hasSession);
      const phase = String(session.state?.sync?.phase ?? "idle");
      const waiting = phase === "compacting" && session.state?.sync?.waiting === true;
      const running = session.action !== null || session.state?.runningTask != null || phase === "compacting";
      const offline = !hasSession && (global.error !== "" || global.status?.connected === false);
      const connecting = !hasSession && !offline && global.loading === true && global.updatedAt === 0;
      const tone = session.actionError !== "" ? "error" : running ? "running" : offline ? "error" : syncTone(session.state);
      const lastTaskError = String(session.state?.lastTask?.error ?? session.state?.lastTask?.cause ?? "").replace(/^Error:\s*/, "").trim();
      const stateError = pickError({
        actionError: session.actionError,
        pollError: session.pollError,
        lastTaskError,
        stateError: String(session.state?.error ?? "")
      });
      const text = !hasSession ? offline ? t("navOffline") : connecting ? t("navConnecting") : t("navNoSession") : session.actionError !== "" ? t("syncFailed") : running ? waiting ? t("syncWaiting") : phase === "compacting" ? t("syncCompacting") : t("syncSyncing") : syncLabel(syncTone(session.state), session.state, t);
      const hint = stateError !== "" ? stateError : t("topChipHint");
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: `ov-topChip ov-topChip-tone-${tone}`,
          "data-ov-top-chip": "openviking",
          "data-ov-tone": tone,
          onClick: () => {
            if (hasSession) openOvPanel(ctx);
          },
          disabled: !hasSession,
          title: hint,
          "aria-label": stateError !== "" ? `${text} \u2014 ${stateError}` : text,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-topChip-dot", "aria-hidden": "true" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-topChipText", children: text })
          ]
        }
      );
    }
    function useCurrentSessionId(ctx) {
      const current = ctx?.uiSession?.current;
      const source = current ?? null;
      const subscribe = (0, import_react2.useCallback)(
        (cb) => source ? source.subscribe(cb) : () => {
        },
        [source]
      );
      const getSnapshot = (0, import_react2.useCallback)(() => {
        const key = source?.value?.key;
        return typeof key === "string" && key !== "" ? key : void 0;
      }, [source]);
      return (0, import_react2.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
    }
    function SessionPanel({ ctx, t, sessionId: sessionIdProp }) {
      useStyle();
      const current = useCurrentSessionId(ctx);
      const sessionId = current ?? sessionIdProp;
      const session = useSessionSync(sessionId);
      const hasSession = typeof sessionId === "string" && sessionId !== "";
      const global = useOvStore(hasSession);
      const recent = (global.status?.tasks?.recent ?? []).filter((task) => task.resourceId === sessionId).slice(0, 3);
      const running = session.action !== null || session.state?.runningTask != null;
      const tone = session.actionError !== "" ? "error" : running ? "running" : syncTone(session.state);
      const stage = session.progress?.stage || session.state?.runningTask?.stage || "";
      const error = pickError({
        actionError: session.actionError,
        pollError: session.pollError,
        lastTaskError: String(session.state?.lastTask?.error ?? ""),
        stateError: String(session.state?.error ?? "")
      });
      if (!hasSession) {
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-sessionPanel", "data-ov-panel": "session", "data-ov-width": "narrow", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-empty", children: t("navNoSession") }) });
      }
      const shortId = sessionId.length > 14 ? `${sessionId.slice(0, 12)}\u2026` : sessionId;
      const commits = Number(session.state?.commitCount ?? 0);
      const lastCommitAt = String(session.state?.lastCommitAt ?? "");
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-sessionPanel", "data-ov-panel": "session", "data-ov-width": "narrow", "data-ov-session-id": sessionId, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "ov-sessionPanelHead", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OvStatusDot, { tone, pulse: running }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-sessionPanelHeadText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-sessionPanelTitle", children: t("sessionPanelTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-sessionPanelId", title: sessionId, children: shortId })
          ] }),
          running ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { active: true, children: session.compacting ? t("syncCompacting") : t("syncExtracting") }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          OvMeter,
          {
            pending: Number(session.state?.pendingTokens ?? 0),
            threshold: Number(session.state?.threshold ?? 0),
            tone,
            label: t("pendingTokens")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OvStageTrail, { stage, running, t }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("dl", { className: "ov-sessionMeta", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-sessionMetaRow", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: t("commits") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { children: commits })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-sessionMetaRow", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dt", { children: t("lastCommit") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dd", { title: lastCommitAt, children: lastCommitAt !== "" ? formatTime(lastCommitAt) : "\u2014" })
          ] })
        ] }),
        error !== "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-error ov-sessionError", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-sessionErrorText", children: error }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            import_dsh_client_ui_primitives.Button,
            {
              size: "sm",
              variant: "outline",
              "data-ov-action": "retry",
              onClick: () => {
                ovStore.clearActionError(sessionId);
                void ovStore.retry(sessionId);
              },
              children: t("retry")
            }
          )
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-sessionActions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            import_dsh_client_ui_primitives.Button,
            {
              size: "sm",
              variant: "primary",
              "data-ov-action": "sync",
              disabled: session.busy || session.compacting,
              onClick: () => void ovStore.sync(sessionId),
              children: t("syncAndCompact")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            import_dsh_client_ui_primitives.Button,
            {
              size: "sm",
              variant: "outline",
              "data-ov-action": "commit",
              disabled: session.busy || session.compacting,
              onClick: () => void ovStore.commit(sessionId),
              children: t("commitOnly")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            import_dsh_client_ui_primitives.Button,
            {
              size: "sm",
              variant: "ghost",
              "data-ov-action": "refresh",
              disabled: session.busy,
              onClick: () => void ovStore.refreshSession(sessionId, { force: true }),
              children: t("refresh")
            }
          )
        ] }),
        recent.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-sessionRecent", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h4", { className: "ov-sessionRecentTitle", children: t("recentSessionTasks") }),
          recent.map((task) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-sessionRecentItem", "data-ov-recent-task": true, "data-session-id": task.resourceId, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: task.type }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: task.status }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: task.stage })
          ] }, task.taskId))
        ] }) : null
      ] });
    }
    function OpenVikingNavIcon({
      size = 18,
      active = false
    }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ovnav-icon", "data-ov-nav-icon": "openviking", "data-active": active ? "true" : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OpenVikingLogo, { size }) });
    }
    function OpenVikingNavCount({ t, wide = false }) {
      const snapshot = useOvStore(wide === true);
      const unresolved = unresolvedFailureCount(snapshot.status?.tasks?.counts);
      if (wide !== true || unresolved <= 0) return null;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ovnav-count ovnav-countError", title: t("navFailedDesc"), children: unresolved > 99 ? "99+" : String(unresolved) });
    }
    function GlobalPage({
      ctx,
      t,
      sessionId: sessionIdProp
    }) {
      useStyle();
      const [tab, setTab] = (0, import_react2.useState)("overview");
      const [localeRevision, setLocaleRevision] = (0, import_react2.useState)(0);
      const [repairing, setRepairing] = (0, import_react2.useState)(false);
      const [repair, setRepair] = (0, import_react2.useState)(null);
      const current = useCurrentSessionId(ctx);
      const sessionId = current ?? sessionIdProp;
      const hasSession = typeof sessionId === "string" && sessionId !== "";
      const global = useOvStore(true);
      const session = useSessionSync(hasSession ? sessionId : void 0);
      const status = global.status;
      const running = session.action !== null || session.state?.runningTask != null || session.compacting;
      const tone = session.actionError !== "" ? "error" : running ? "running" : syncTone(session.state);
      const stage = session.progress?.stage || session.state?.runningTask?.stage || "";
      const healthLabel = status === null ? t("disconnected") : status.connected ? t("queueHealthy") : t("disconnected");
      const error = global.error;
      const kpis = [
        { key: "sessions", label: t("globalSessions"), value: status?.sessions?.total ?? null },
        { key: "pending", label: t("globalPending"), value: status?.queue?.pending ?? null },
        { key: "running", label: t("globalRunning"), value: status?.queue?.inProgress ?? null },
        { key: "memories", label: t("globalMemories"), value: status?.memories?.total ?? null },
        { key: "unresolved", label: t("globalFailed"), value: status ? unresolvedFailureCount(status.tasks?.counts) : null }
      ];
      (0, import_react2.useEffect)(() => {
        return ctx.locale.subscribe(() => setLocaleRevision((value) => value + 1));
      }, [ctx.locale]);
      const repairTasks = (0, import_react2.useCallback)(
        async (taskIds) => {
          setRepairing(true);
          try {
            const result = await ctx.connection.rpc.call("/api", REPAIR_ENDPOINT, { taskIds });
            if (!result?.ok) {
              setRepair({ ok: false, results: [], error: String(result?.error?.message ?? "unknown error") });
            } else {
              setRepair(result.value);
            }
          } catch (cause) {
            setRepair({ ok: false, results: [], error: String(cause?.message ?? cause) });
          } finally {
            setRepairing(false);
            await ovStore.refreshStatus({ force: true });
          }
        },
        [ctx.connection]
      );
      const tabs = (0, import_react2.useMemo)(() => statusTabs(t), [localeRevision, t]);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ovside-panel ov-global", "data-ov-panel": "global", "data-ov-width": "wide", "data-ov-session-id": hasSession ? sessionId : void 0, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "ov-globalHeader", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-globalHeading", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-pulseEyebrow", children: t("flowEyebrow") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-globalTitleRow", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-pulseBeacon", "aria-hidden": "true", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {})
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "ov-title", "data-ov-global-title": true, children: t("globalTitle") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-pulseBadge", "data-state": status === null ? "offline" : status.connected ? "ok" : "warn", title: healthLabel, children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-pulseBadgeDot", "aria-hidden": "true" }),
                healthLabel
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-subtitle", children: t("globalDesc") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Button, { size: "sm", variant: "ghost", onClick: () => void ovStore.refreshStatus({ force: true }), disabled: global.loading, children: global.loading ? t("refreshing") : t("refresh") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-globalKpi", "data-ov-global-kpi": true, role: "group", "aria-label": t("flowTitle"), children: kpis.map((kpi) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-kpi", "data-key": kpi.key, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-kpiValue", children: kpi.value === null ? "\u2014" : kpi.value }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-kpiLabel", children: kpi.label })
        ] }, kpi.key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-sessionMini", "data-ov-session-mini": true, "data-ov-session-id": hasSession ? sessionId : void 0, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "ov-sessionMiniHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OvStatusDot, { tone, pulse: running }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-sessionMiniTitle", children: t("sessionPanelTitle") }),
            hasSession ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-sessionMiniId", title: sessionId, children: sessionId }) : null
          ] }),
          hasSession ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              OvMeter,
              {
                pending: Number(session.state?.pendingTokens ?? 0),
                threshold: Number(session.state?.threshold ?? 0),
                tone,
                label: t("pendingTokens"),
                compact: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(OvStageTrail, { stage, running, t, compact: true }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-sessionMiniActions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Button, { size: "sm", variant: "outline", "data-ov-action": "open-right", onClick: () => openOvPanel(ctx), children: t("openRightPanel") }) })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-empty", children: t("navNoSession") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MemoryFlow, { t, status, session }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.SegmentedTabs, { items: tabs, value: tab, onChange: (value) => setTab(value), label: t("globalTitle") }),
        error !== "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-error", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: "error" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            t("failed"),
            ": ",
            error
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Button, { size: "sm", variant: "outline", onClick: () => void ovStore.refreshStatus({ force: true }), children: t("reload") })
        ] }) : null,
        status === null && error === "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-loading", children: t("refreshing") }) : null,
        status !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-globalView", "data-ov-global-view": true, "data-ov-view": tab, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          StatusPanels,
          {
            status,
            tab,
            t,
            repair,
            repairing,
            onRepair: (taskIds) => void repairTasks(taskIds),
            onDismissRepair: () => setRepair(null)
          }
        ) }) : null
      ] });
    }
    function MemoryFlow({ t, status, session }) {
      const inProgress = status?.queue?.inProgress ?? null;
      const task = session.state?.runningTask ?? null;
      const busy = session.action !== null || session.compacting || task !== null || Number(inProgress ?? 0) > 0;
      const activeStep = flowStepOf(task?.stage);
      const activeIndex = activeStep === null ? -1 : FLOW_STEP_ORDER.indexOf(activeStep);
      const stageRaw = String(task?.stage ?? "").trim();
      const tone = busy ? `${t("flowBusy")} \xB7 ${stageRaw !== "" ? stageText(stageRaw, t) : t("stageUnknown")}` : t("stepIdle");
      const stepStateOf = (index) => {
        if (!busy || activeIndex < 0) return "waiting";
        if (index < activeIndex) return "done";
        if (index === activeIndex) return "active";
        return "waiting";
      };
      const stateTextOf = (state) => state === "active" ? t("flowStepRunning") : state === "done" ? t("flowStepDone") : t("flowStepWaiting");
      const boxes = [
        { key: "sessions", role: "count", label: t("sessionTotal"), value: status?.sessions?.total ?? null },
        { key: "pending", role: "count", label: t("queuePending"), value: status?.queue?.pending ?? null },
        { key: "running", role: "count", label: t("queueInProgress"), value: inProgress, active: busy },
        { key: "extract", role: "step", label: t("flowStepExtract"), value: stateTextOf(stepStateOf(0)), state: stepStateOf(0) },
        { key: "embed", role: "step", label: t("flowStepEmbed"), value: stateTextOf(stepStateOf(1)), state: stepStateOf(1) },
        { key: "write", role: "step", label: t("flowStepWrite"), value: stateTextOf(stepStateOf(2)), state: stepStateOf(2) },
        { key: "memories", role: "count", label: t("memoryTotal"), value: status?.memories?.total ?? null }
      ];
      const chain = boxes.map((box) => `${box.label} ${box.value === null ? "\u2014" : box.value}`).join(" \u2192 ");
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-flow", "data-ov-flow": busy ? "busy" : "idle", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-flowHead", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-flowIcon", "aria-hidden": "true", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {})
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-flowText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-flowTitle", children: t("flowTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-flowSubtitle", children: t("flowSubtitle") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-flowChip", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-flowToneDot", "aria-hidden": "true" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-flowTone", title: tone, children: tone })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-flowLegend", "aria-hidden": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-flowLegendItem", "data-tone": "idle", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
            t("flowStepWaiting")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-flowLegendItem", "data-tone": "active", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
            t("flowStepRunning")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-flowLegendItem", "data-tone": "done", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", {}),
            t("flowStepDone")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-flowLegendItem ov-flowLegendEdge", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", {}),
            t("flowBusy")
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-flowCanvas", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-flowTrack", role: "group", "aria-label": `${t("flowTitle")}\uFF1A${chain}`, children: boxes.map((box, index) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(React2.Fragment, { children: [
            index > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-flowArrow", "aria-hidden": "true" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "div",
              {
                className: "ov-flowBox",
                "data-key": box.key,
                "data-role": box.role,
                "data-state": box.state,
                "data-active": box.active === true ? "true" : void 0,
                title: `${box.label} ${box.value === null ? "\u2014" : box.value}`,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-flowBoxDot", "aria-hidden": "true" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-flowBoxLabel", children: box.label }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-flowBoxValue", children: box.value === null ? "\u2014" : box.value })
                ]
              }
            )
          ] }, box.key)) }),
          task !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-flowMeta", children: `${String(task.type ?? "")} \xB7 ${String(task.taskId).slice(0, 8)}` }) : null
        ] })
      ] });
    }
    function StatusPanels({
      status,
      tab,
      t,
      repair,
      repairing,
      onRepair,
      onDismissRepair
    }) {
      if (tab === "overview") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Overview, { status, t });
      if (tab === "capture") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Capture, { status, t });
      if (tab === "memory") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Memory, { status, t });
      if (tab === "tasks") {
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Tasks,
          {
            status,
            t,
            repair,
            repairing,
            onRepair,
            onDismissRepair
          }
        );
      }
      if (tab === "components") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Components, { status, t });
      if (tab === "studio") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StudioFrame, { url: status.url, t });
      return null;
    }
    function StudioFrame({ url, t }) {
      const [loaded, setLoaded] = (0, import_react2.useState)(false);
      const base = String(url ?? "").replace(/\/+$/, "");
      if (base === "") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: t("studioNoUrl") });
      const src = `${base}/studio/home`;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ovstudio", children: [
        loaded ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ovstudio-loading", children: t("studioLoading") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "iframe",
          {
            className: "ovstudio-frame",
            src,
            title: t("studio"),
            onLoad: () => setLoaded(true),
            allow: "clipboard-read; clipboard-write",
            referrerPolicy: "no-referrer"
          }
        )
      ] });
    }
    function statusTabs(t) {
      return [
        { value: "overview", label: t("overview"), id: "ov-tab-overview", panelId: "ov-panel-overview" },
        { value: "capture", label: t("autoCapture"), id: "ov-tab-capture", panelId: "ov-panel-capture" },
        { value: "memory", label: t("memoryTitle"), id: "ov-tab-memory", panelId: "ov-panel-memory" },
        { value: "tasks", label: t("tasks"), id: "ov-tab-tasks", panelId: "ov-panel-tasks" },
        { value: "components", label: t("componentsTitle"), id: "ov-tab-components", panelId: "ov-panel-components" },
        { value: "studio", label: t("studio"), id: "ov-tab-studio", panelId: "ov-panel-studio" }
      ];
    }
    function createSection(ctx, t) {
      return function OpenVikingSettingsSection() {
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SettingsSection, { ctx, t });
      };
    }
    function SettingsSection({ ctx, t }) {
      const snapshot = useOvStore(true);
      const [testing, setTesting] = (0, import_react2.useState)(false);
      const [testResult, setTestResult] = (0, import_react2.useState)(null);
      const [localeRevision, setLocaleRevision] = (0, import_react2.useState)(0);
      (0, import_react2.useEffect)(() => ctx.locale.subscribe(() => setLocaleRevision((value) => value + 1)), [ctx.locale]);
      useStyle();
      const test = async () => {
        setTesting(true);
        try {
          await ovStore.refreshStatus({ force: true });
          const next = ovStore.getSnapshot();
          const status2 = next.status;
          if (status2 !== null && status2.connected && next.error === "") {
            const version = String(status2.version ?? "").trim();
            setTestResult({ ok: true, text: version === "" ? t("testOk") : `${t("testOk")} \xB7 ${version}` });
          } else {
            const reason = next.error !== "" ? next.error : String(status2?.healthError ?? "");
            setTestResult({ ok: false, text: reason === "" ? t("testFailed") : `${t("testFailed")}: ${reason}` });
          }
        } finally {
          setTesting(false);
        }
      };
      const status = snapshot.status;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-page ov-settings", "data-ov-panel": "settings", "data-locale-revision": localeRevision, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "ov-header", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-headerText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "ov-title", children: t("settingsTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-subtitle", children: t("settingsDesc") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_dsh_client_ui_primitives.Pill, { active: status?.connected === true, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: status === null ? "idle" : status.connected ? "done" : "error", size: 8 }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-badgeText", children: status === null ? t("refreshing") : status.connected ? t("connected") : t("notConnected") })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint ov-settingsReadonly", children: t("settingsReadonly") }),
        snapshot.error !== "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-error", role: "alert", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: "error" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            t("failed"),
            ": ",
            snapshot.error
          ] })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-settingBlock", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-settingTitle", children: t("connection") }),
          status !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ServerConfig, { status, t }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-loading", children: t("refreshing") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-settingActions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Button, { size: "sm", variant: "outline", "data-ov-action": "test-connection", disabled: testing, onClick: () => void test(), children: testing ? t("refreshing") : t("testConnection") }),
            testResult !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-testResult", role: "status", "data-ov-test-result": testResult.ok ? "ok" : "failed", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: testResult.ok ? "done" : "error", size: 8 }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: testResult.text })
            ] }) : null
          ] })
        ] }),
        status !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "ov-settingBlock", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Capture, { status, t }) }) : null,
        status !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "ov-settingBlock", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Components, { status, t }) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-settingBlock", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-settingTitle", children: t("logs") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint", children: t("settingsLogsHint") })
        ] })
      ] });
    }
    function checkStatus(check) {
      if (typeof check === "string") return check;
      const status = check?.status;
      return typeof status === "string" ? status : "";
    }
    function Overview({ status, t }) {
      const checks = status.ready?.checks ?? {};
      const readyCount = Object.values(checks).filter((check) => checkStatus(check) === "ok").length;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-hero", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-heroTop", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-heroText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-workspace", children: t("workspace") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-url", children: status.url || t("empty") })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-badges", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_dsh_client_ui_primitives.Pill, { active: status.connected, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: status.connected ? "done" : "error", size: 8 }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-badgeText", children: status.connected ? t("connected") : t("disconnected") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-badgeText", children: [
              t("version"),
              " ",
              status.version || t("empty")
            ] }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-actions", children: [
            status.url !== "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { className: "ov-linkButton", href: status.url, target: "_blank", rel: "noreferrer", children: t("open") }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { className: "ov-linkButton ov-linkButtonGhost", href: "https://github.com/volcengine/OpenViking", target: "_blank", rel: "noreferrer", children: t("official") })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cards", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("autoCapture") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardValue", children: status.autoCapture.enabled ? t("autoCaptureOn") : t("autoCaptureOff") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardHint", children: t("autoCaptureHint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("componentsTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cardValue", children: [
              readyCount,
              "/",
              Object.keys(checks).length || 0,
              " ",
              t("componentReady")
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardHint", children: status.connected ? t("queueHealthy") : status.healthError || t("disconnected") })
          ] })
        ] })
      ] });
    }
    function Capture({ status, t }) {
      const sourceLabel = status.autoCapture.source === "env" ? t("captureSourceEnv") : status.autoCapture.source === "ovcli.conf" ? t("captureSourceFile") : t("captureSourceDefault");
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cards", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("autoCapture") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cardValue", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: status.autoCapture.enabled ? "done" : "idle", size: 10 }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: status.autoCapture.enabled ? t("autoCaptureOn") : t("autoCaptureOff") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cardHint", children: [
              t("captureSource"),
              ": ",
              sourceLabel
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("commitThreshold") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cardValue", children: [
              status.captureConfig.commitTokenThreshold,
              " tokens"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardHint", children: t("commitThresholdHint") })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cards", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("localPending") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardValue", children: status.pendingLocal }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardHint", children: t("localPendingHint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("captureMode") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardValue", children: status.captureConfig.captureMode }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cardHint", children: [
              t("queuePending"),
              ": ",
              status.queue.pending ?? t("empty"),
              " \xB7 ",
              t("queueInProgress"),
              ": ",
              status.queue.inProgress ?? t("empty")
            ] })
          ] })
        ] })
      ] });
    }
    function Memory({ status, t }) {
      const categories = Object.entries(status.memories?.byCategory ?? {}).filter(([, count]) => count > 0);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cards", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("memoryTotal") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardValue", children: status.memories?.total ?? t("empty") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardHint", children: t("memoryVectorNote") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "ov-card", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardTitle", children: t("sessionsTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-cardValue", children: status.sessions.total }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cardHint", children: [
              t("sessionRecent"),
              ": ",
              status.sessions.recentCount,
              " \xB7 ",
              t("sessionLast"),
              ": ",
              formatTime(status.sessions.lastModified)
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("memoryByCategory") }),
          categories.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: t("empty") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "ov-list", children: categories.map(([name, count]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabel", children: name }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue", children: count })
          ] }, name)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("sessionsTitle") }),
          status.sessions.recent.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: t("empty") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "ov-list", children: status.sessions.recent.map((session) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabel ov-ellipsis", children: session.sessionId }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue", children: formatTime(session.modified) })
          ] }, session.sessionId)) })
        ] })
      ] });
    }
    function Tasks({
      status,
      t,
      repair,
      repairing,
      onRepair,
      onDismissRepair
    }) {
      const tasks = status.tasks;
      if (tasks === null || tasks === void 0) {
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint", children: t("tasksHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: t("empty") })
        ] });
      }
      if (tasks.error !== "") {
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint", children: t("tasksHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-error", role: "alert", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: "error" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
              t("failed"),
              ": ",
              tasks.error
            ] })
          ] })
        ] });
      }
      const counts = tasks.counts ?? { total: 0, pending: 0, running: 0, cancelling: 0, completed: 0, failed: 0, cancelled: 0 };
      const running = (counts.pending ?? 0) + (counts.running ?? 0) + (counts.cancelling ?? 0);
      const unresolved = unresolvedFailureCount(counts);
      const byType = Object.entries(tasks.byType ?? {}).sort((a, b) => b[1] - a[1]);
      const failed = tasks.failed ?? [];
      const repairBox = React2.useRef(null);
      React2.useEffect(() => {
        if (repair === null) return;
        const node = repairBox.current;
        if (!node || typeof node.scrollIntoView !== "function") return;
        node.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }, [repair]);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint", children: t("tasksHint") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stats", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stat, { label: t("taskTotal"), value: counts.total ?? 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stat, { label: t("taskActive"), value: running }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stat, { label: t("taskFailed"), value: counts.failed ?? 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Stat, { label: t("taskLatest"), value: null, text: formatTime(tasks.latestAt) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-cards", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("taskByStatus") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("ul", { className: "ov-list", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusRow, { label: t("taskPending"), value: counts.pending ?? 0, state: "warning" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusRow, { label: t("taskRunning"), value: counts.running ?? 0, state: "warning" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusRow, { label: t("taskCompleted"), value: counts.completed ?? 0, state: "done" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusRow, { label: t("taskFailed"), value: counts.failed ?? 0, state: "idle" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusRow, { label: t("taskUnresolved"), value: unresolved, state: unresolved ? "warning" : "done" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StatusRow, { label: t("taskCancelled"), value: (counts.cancelled ?? 0) + (counts.cancelling ?? 0), state: "idle" })
            ] }),
            counts.failed ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint", children: t("taskUnresolvedHint") }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("taskByType") }),
            byType.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: t("empty") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "ov-list", children: byType.map(([name, count]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabel ov-ellipsis", children: name }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue", children: count })
            ] }, name)) })
          ] })
        ] }),
        failed.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", "data-ov-failed-list": true, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("taskFailed") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "ov-list", children: failed.map((task) => {
            const disposition = task.disposition || "open";
            const resolved = disposition === "covered" || disposition === "empty";
            const advice = causeAdvice(task.cause, t);
            return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "li",
              {
                className: "ov-listItem ov-failedItem",
                "data-ov-failed-item": true,
                "data-task-id": task.taskId,
                "data-disposition": disposition,
                title: resolved && task.error !== "" ? task.error : void 0,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-failedItemHead", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabel ov-ellipsis", title: task.taskId, children: task.type }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-listValue", children: [
                      taskDispositionLabel(disposition, t),
                      resolved ? "" : ` \xB7 ${causeLabel(task.cause, t)}`
                    ] })
                  ] }),
                  !resolved && advice !== "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint ov-hintFlush", children: advice }) : null,
                  !resolved && task.error !== "" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint ov-hintFlush", children: task.error }) : null
                ]
              },
              task.taskId
            );
          }) })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel ov-repairBox", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-repairText", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("taskRepairAll") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint ov-hintFlush", children: t("taskRepairHint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-repairActions", children: [
            repair !== null && repair.ok !== false ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-badgeText", children: [
              t("taskUnresolved"),
              " ",
              unresolved
            ] }) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Button, { size: "sm", variant: "outline", onClick: () => onRepair([]), disabled: repairing || unresolved === 0, children: repairing ? t("taskRepairing") : t("taskRepairStart") })
          ] })
        ] }),
        repair !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: repairBox, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(RepairResult, { repair, t, onDismiss: onDismissRepair }) }) : null
      ] });
    }
    function RepairResult({ repair, t, onDismiss }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-panelHeader", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("taskRepairResult") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-actions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Button, { size: "sm", variant: "ghost", onClick: onDismiss, children: t("dismiss") }) })
        ] }),
        repair.ok === false ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-error ov-errorInline", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: "error" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: repair.error || t("failed") })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-badges ov-badgesSpaced", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-badgeText", children: [
              t("taskRepaired"),
              ": ",
              repair.retried ?? 0
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-badgeText", children: [
              t("taskCovered"),
              ": ",
              repair.covered ?? 0
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-badgeText", children: [
              t("taskNoPending"),
              ": ",
              repair.empty ?? 0
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.Pill, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-badgeText", children: [
              t("taskUnresolved"),
              ": ",
              repair.failed ?? 0
            ] }) })
          ] }),
          repair.results.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: t("taskNoFailed") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "ov-list ov-listSpaced", children: repair.results.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem ov-taskCell", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-listLabel ov-taskCell", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: item.ok === true ? "done" : "error", size: 10 }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabelText ov-ellipsis", children: item.taskId || "\u2014" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue ov-ellipsis", children: `${actionLabel(item.action, t)} \xB7 ${item.message}` })
          ] }, `${item.taskId}-${item.action}`)) })
        ] })
      ] });
    }
    function Components({ status, t }) {
      const checks = status.ready?.checks ?? {};
      const entries = Object.entries(checks);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stack", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("componentsTitle") }),
          entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-empty", children: status.readyError || t("empty") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "ov-list", children: entries.map(([name, check]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-listLabel", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state: checkStatus(check) === "ok" ? "done" : "warning", size: 10 }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabelText", children: name })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue", children: checkStatus(check) === "ok" ? t("componentReady") : t("componentNotReady") })
          ] }, name)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "ov-panel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: "ov-panelTitle", children: t("queueTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("ul", { className: "ov-list", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(QueueRow, { label: t("queuePending"), value: status.queue.pending }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(QueueRow, { label: t("queueInProgress"), value: status.queue.inProgress }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(QueueRow, { label: t("queueProcessed"), value: status.queue.processed }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(QueueRow, { label: t("queueErrors"), value: status.queue.hasErrors ? 1 : 0 })
          ] })
        ] })
      ] });
    }
    function ServerConfig({ status, t }) {
      const [open, setOpen] = (0, import_react2.useState)(false);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-stack", "data-ov-server-config": "openviking", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        import_dsh_client_ui_primitives.DisclosureRow,
        {
          icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.IconChevronDownOutlineRegular, {}),
          title: t("serverConfig"),
          open,
          expandable: true,
          onToggle: () => setOpen((value) => !value),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("ul", { className: "ov-list ov-listSpaced", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ConfigRow, { label: t("serverUrl"), value: status.url || t("empty") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ConfigRow, { label: t("serverApiKey"), value: status.apiKeyPresent ? status.apiKeyMasked : t("serverApiKeyMissing") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ConfigRow, { label: t("serverAuthMode"), value: status.authMode || t("empty") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ConfigRow, { label: t("serverVersion"), value: status.version || t("empty") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ConfigRow, { label: t("serverCheckedAt"), value: formatTime(status.checkedAt) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "ov-hint", children: t("serverConfigHint") })
          ]
        }
      ) });
    }
    function Stat({ label, value, text }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ov-stat", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-statValue ov-ellipsis", children: text !== void 0 ? text : value === null ? "\u2014" : value }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ov-statLabel", children: label })
      ] });
    }
    function StatusRow({ label, value, state }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ov-listLabel", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives.StateDot, { state, size: 10 }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabelText", children: label })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue", children: value })
      ] });
    }
    function QueueRow({ label, value }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabel", children: label }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue", children: value === null ? "\u2014" : value })
      ] });
    }
    function ConfigRow({ label, value }) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "ov-listItem", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listLabel", children: label }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ov-listValue ov-ellipsis", children: value })
      ] });
    }
    function actionLabel(action, t) {
      if (action === "retried") return t("taskActionRetried");
      if (action === "covered") return t("taskActionCovered");
      if (action === "empty") return t("taskActionEmpty");
      if (action === "skipped") return t("taskActionSkipped");
      if (action === "unsupported") return t("taskActionUnsupported");
      if (action === "missing") return t("taskActionMissing");
      return action;
    }
    function formatTime(value) {
      if (!value) return "\u2014";
      const stamp = Date.parse(value);
      if (!Number.isFinite(stamp)) return value;
      return new Date(stamp).toLocaleString();
    }
    function useStyle() {
      (0, import_react2.useEffect)(() => {
        const id = "openviking-settings-style";
        let style = document.getElementById(id);
        if (style === null) {
          style = document.createElement("style");
          style.id = id;
          document.head.appendChild(style);
        }
        if (style.textContent !== PAGE_CSS) style.textContent = PAGE_CSS;
      }, []);
    }
    var commandPlugin = (function() {
      const h = React2.createElement;
      const MARK_PATH_OV = "M20.5 84H31L70 16.45H67ZM37 84 76 16.45V84Z";
      const MARK_VIEWBOX_OV = "4 3 15 18";
      const ARM_COLOR_OV = "var(--dsw-alias-state-error-primary, #e5484d)";
      const ARM_BG_OV = "rgba(229,72,77,.14)";
      const ARM_BG_HOVER_OV = "rgba(229,72,77,.22)";
      const REST_STYLE_OV = {
        display: "grid",
        placeItems: "center",
        flex: "none",
        width: "32px",
        height: "32px",
        padding: "0",
        border: "none",
        borderRadius: "999px",
        background: "var(--dsw-specific-selector, rgba(127,127,127,.14))",
        color: "var(--dsw-alias-label-primary, currentColor)",
        cursor: "pointer",
        transition: "background 120ms ease, color 120ms ease"
      };
      const ARMED_STYLE_OV = Object.assign({}, REST_STYLE_OV, {
        color: ARM_COLOR_OV,
        background: ARM_BG_OV
      });
      function OvMark_OV() {
        return h(
          "svg",
          {
            viewBox: MARK_VIEWBOX_OV,
            width: 16,
            height: 16,
            "aria-hidden": "true",
            focusable: "false",
            style: { display: "block" }
          },
          h("path", { d: MARK_PATH_OV, transform: "scale(.24)", fill: "currentColor" })
        );
      }
      function OvButton_OV(props) {
        const inputActions = props && props.inputActions;
        const [armed, setArmed] = React2.useState(false);
        const onClick = () => {
          if (!armed) {
            setArmed(true);
            return;
          }
          setArmed(false);
          if (!inputActions || typeof inputActions.setDraft !== "function") {
            if (typeof console !== "undefined" && console.error) {
              console.error(
                "[dsh-ov-command] inputActions.setDraft is unavailable; cannot submit /ov"
              );
            }
            return;
          }
          inputActions.setDraft("/ov");
          if (typeof inputActions.submit === "function") inputActions.submit();
        };
        return h(
          "button",
          {
            type: "button",
            className: armed ? "ov-cmd-button is-armed" : "ov-cmd-button",
            style: armed ? ARMED_STYLE_OV : REST_STYLE_OV,
            "data-ov-armed": armed ? "1" : "0",
            "aria-pressed": armed ? "true" : "false",
            "aria-label": armed ? "OpenViking\uFF1A\u518D\u70B9\u4E00\u6B21\uFF0C\u4E0A\u4F20\u5F53\u524D\u4F1A\u8BDD\u5E76\u5220\u9664\u672C\u4F1A\u8BDD" : "OpenViking\uFF1A\u4E0A\u4F20\u5F53\u524D\u4F1A\u8BDD",
            title: armed ? "\u518D\u70B9\u4E00\u6B21\uFF1A\u4E0A\u4F20\u5230 OpenViking \u5E76\u5220\u9664\u672C\u4F1A\u8BDD" : "OpenViking\uFF1A\u4E0A\u4F20\u5F53\u524D\u4F1A\u8BDD\uFF08\u70B9\u4E24\u6B21\uFF09",
            // Keep the editor focused so the user can keep typing.
            onMouseDown: (event) => event.preventDefault(),
            onClick
          },
          h(OvMark_OV)
        );
      }
      const CSS_OV = [
        ".ov-cmd-button{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;",
        "border:none;border-radius:999px;",
        "background:var(--dsw-specific-selector, rgba(127,127,127,.14));",
        "color:var(--dsw-alias-label-primary, currentColor);",
        "cursor:pointer;transition:background 120ms ease,color 120ms ease;}",
        ".ov-cmd-button:hover{background:var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.24));}",
        ".ov-cmd-button.is-armed{color:" + ARM_COLOR_OV + ";background:" + ARM_BG_OV + ";}",
        ".ov-cmd-button.is-armed:hover{background:" + ARM_BG_HOVER_OV + ";}"
      ].join("");
      const STYLE_TAG_ID = "dsh-ov-command-style";
      function ensureStyleTag() {
        if (typeof document === "undefined" || !document) return;
        if (document.getElementById(STYLE_TAG_ID)) return;
        const parent = document.head || document.documentElement;
        if (!parent) return;
        const tag = document.createElement("style");
        tag.id = STYLE_TAG_ID;
        tag.textContent = CSS_OV;
        parent.appendChild(tag);
      }
      const plugin = {
        inject: ["slots"],
        apply(ctx) {
          ensureStyleTag();
          ctx.slots.inject(
            "conversation.input.left",
            () => ctx.slots.register(
              { name: "conversation.input.left", id: "ov-command", order: 0 },
              OvButton_OV
            )
          );
        }
      };
      return plugin;
      return plugin;
    })();
    var inject = [.../* @__PURE__ */ new Set([...settingsInject, "slots"])];
    function apply(ctx) {
      applySettings(ctx);
      commandPlugin.apply(ctx);
    }
    
    return module.exports;
} });
