export const origin = "https://xeon-space.com";
export const github = "https://github.com/littlesmilelove";
export const social = "https://x.com/xeon_roam";

// Each case is an engineering note, not a repository listing. Private repository
// names, employer/client details and internal endpoints are intentionally omitted.
// Schema for one case:
// id, no, color, cover, category, period, stack, name, title, summary, facts,
// facts: [value or [zhValue, enValue], zhDetail, enDetail]; links: [[zh, en], url].
// flow [zhLabel, zhDetail, enLabel, enDetail], sections [{id,title,paragraphs}],
// limits, demo, demoAfter, links.
export const projects = [
  {
    id: "meeting-audio",
    no: "01",
    color: "#cf4a1c",
    cover: "wave",
    category: ["音视频", "Audio"],
    period: ["2025–2026", "2025–2026"],
    stack: ["Kotlin", "ASP.NET Core", "AudioRecord", "Room", "WorkManager", "WebSocket", "Aliyun OSS"],
    name: ["会议录音系统", "Meeting recorder"],
    title: ["开着会断了网，录音会丢吗？", "When the network drops mid-meeting"],
    summary: [
      "我让手机一边把声音存成文件，一边发给转写服务。断网时字幕会停，录音照常继续。只要上传会话还有效，重连时就只补传没收到回执的部分。",
      "The phone saves a WAV file while it streams audio for live captions. If the connection drops, the captions freeze but recording continues. As long as the upload session is still valid, only unconfirmed parts need to be sent again.",
    ],
    facts: [
      ["40 ms", "本地录音和实时转写的音频帧长", "Audio per frame on both recording and transcription paths"],
      ["5 MB × 6", "每片 5 MB，最多同时上传 6 片", "Up to six 5 MB parts upload in parallel"],
      ["SHA-256", "上传前在手机上计算文件指纹", "File hash calculated on the phone before upload"],
    ],
    flow: [
      ["采集", "AudioRecord 每次读 10 ms，按帧截齐后下混成单声道", "Capture", "AudioRecord reads 10 ms batches, aligns complete frames and downmixes to mono"],
      ["分流", "原采样率的音频写进 WAV，另一路重采样到 16 kHz，送去实时转写", "Split", "Save a WAV at the recording rate and resample a second stream to 16 kHz for transcription"],
      ["上传", "文件切成 5 MB 分片，Room 记录每一片的状态和本次上传代号", "Upload", "Files are split into 5 MB parts; Room keeps each part's state and the upload generation"],
      ["转写", "文件合并后提交录音信息。拿到转写结果和摘要，再提取有原文依据的人物关系", "Transcribe", "Submit the recording details after the upload. Use the transcript and summary to identify relationships supported by the text."],
    ],
    sections: [
      {
        id: "capture",
        title: ["一支麦克风，两条音频流", "One microphone, two audio streams"],
        paragraphs: [
          [
            "设备端用 AudioRecord 采 PCM，一般是 48 kHz 双声道。每次读 10 ms，按完整帧截齐后下混成单声道。写本地 WAV 前有一套重采样器，按本机最终用的录音采样率输出；实时转写前还有另一套，把它转成 16 kHz。两条路最后用的采样率可以不同，但切帧都按 40 ms 来。",
            "The Android device captures PCM with AudioRecord, normally at 48 kHz stereo. It reads 10 ms batches, trims to complete frames and downmixes to mono. One resampler prepares samples for the local WAV at the recording rate; another prepares the same microphone signal at 16 kHz for live transcription. The two paths can use different sample rates, but both cut frames at 40 ms.",
          ],
          [
            "字幕慢了几秒，甚至整个 WebSocket 都断了，本地文件仍在写。两路数据都经过 PcmChunker，它把长短不一的输入切成完整的 40 ms 帧，凑不够的部分留到下一次。暂停录音时，我会释放 AudioRecord，恢复后再创建新实例，免得暂停期间还占着麦克风。",
            "If captions lag or the WebSocket drops, the local writer keeps going. PcmChunker turns uneven reads into 40 ms frames, saving any leftover samples for the next read. When I pause recording, I release AudioRecord so other apps can use the microphone. Resuming creates a new instance.",
          ],
        ],
      },
      {
        id: "recovery",
        title: ["断点续传，先认清是哪次上传", "Which upload are we resuming?"],
        paragraphs: [
          [
            "录音结束后，客户端先给文件算 SHA-256，在 Room 里建一条任务记录，再交给 WorkManager。只有连上 Wi-Fi，worker 才开始跑。文件按 5 MB 切开，最多同时传 6 片；每一片的编号、字节范围、ETag 和完成时间都写进 upload_parts 表。下次调度时先读表，把已经完成的编号排除掉，只传剩下的。",
            "When a recording ends, the client hashes the file, creates a Room task and hands it to WorkManager. The worker starts only on Wi-Fi. Files are split into 5 MB parts, up to six in flight, and upload_parts stores each number, byte range, ETag and completion time. On a later run, completed part numbers are read from SQLite and left out before the remaining parts are sent.",
          ],
          [
            "如果上传凭证快过期了，事情就不一样了。离过期还剩 30 秒，或者遇到鉴权错误时，客户端清掉旧会话和分片记录，把上传代号 generation 加一，再申请新会话。之后每次写入进度都要核对这个代号。即使上一轮的 worker 这时才醒来，也没法把旧进度写进新任务。",
            "An expiring credential changes the rules. Within 30 seconds of expiry, or after an authentication error, the client clears the old session and its part records, increments the generation and starts a new upload. Every progress update checks that generation. A worker left over from the last session can wake up, but it can no longer overwrite the new progress.",
          ],
          [
            "还有一种情况更难判断：服务端已经合并完文件，手机却没收到回复。直接重传可能多传一遍，直接标成成功又可能漏掉文件。我的做法是查回同一轮上传的录音记录，核对媒体编号和任务是否一致，再看状态是否已经越过「未上传」。两项都对得上，才按成功处理，继续补交照片帧、查询分析结果。",
            "Sometimes the server has already merged the file when the phone loses the reply. Retrying could send the file twice; assuming success could lose it. I look up the recording for that upload generation and check two things: the media ID must match the task, and the recording must have moved past its initial upload state. Only then do I resume attaching photos and polling for analysis results.",
          ],
        ],
      },
      {
        id: "handoff",
        title: ["文件合并后，谁来确认完成？", "Who confirms the upload?"],
        paragraphs: [
          [
            "对象存储把分片合并好，只说明字节传上去了。客户端还要调服务端的 complete 接口，把大小、ETag、关键帧和摄像头配置交过去；服务端据此更新媒体状态，并返回分析状态。本地状态的提交顺序也有讲究：先更新录音状态，再安排待处理的照片帧附加，最后才把上传任务标成完成。进程要是停在中间，下次恢复还能看到这个未完成的任务，把后面的动作补上。",
            "Merging parts in object storage only means the bytes arrived. The client still calls the server's complete endpoint with size, ETag, key frames and camera profile; the server updates media state and returns an analysis status. Local state is committed in a specific order: update the recording status, enqueue any pending photo-frame attachment, and only then mark the upload task complete. If the process exits in between, recovery still sees the open task and finishes the remaining steps.",
          ],
          [
            "还有一项校验没接上。客户端算出的 CRC64 和对象存储返回的格式对不上，目前只能跳过这一步。现在我用 SHA-256 识别文件，再核对文件大小和 OSS 返回的 ETag。这样可以判断恢复的是不是同一份录音，但少了独立的 CRC64 校验。",
            "I still skip CRC64 verification because the client and object store use incompatible formats. The client identifies the file by its SHA-256 hash and checks its size and the ETag returned by OSS. That helps identify the recording on retry, but leaves the independent CRC64 check unfinished.",
          ],
        ],
      },
      {
        id: "knowledge",
        title: ["没有转写原文，就不更新人物关系", "No transcript, no changes to the graph"],
        paragraphs: [
          [
            "服务端的处理 worker 是一个轮询状态机。queued 任务先交给远端转写服务，拿到外部任务号后进入 processing；之后每一轮只检查到了下次轮询时间的任务。视频任务可以另外配置摘要服务，分别保存逐字稿和摘要的任务号；两边的任务都到终态，结果才会写进结果表。轮询出错会增加尝试次数，连续失败几次后，间隔会拉长到十分钟。",
            "On the server, the processing worker is a polling state machine. A queued task goes to a remote transcription service; once it has an external id it moves to processing and is only revisited when its next poll time is due. Video jobs can use a second summary service and keep two external task ids; results are stored only after both reach a terminal state. Poll errors increment an attempt counter, and repeated failures back off to ten minutes.",
          ],
          [
            "转写结果保存后，服务端才开始提取人物关系。正文和分句列表都为空，就跳过这一步。为了避免同一个人在一次提取中出现两遍，我会去掉手机号的分隔符和 86 前缀，先找本轮尚未保存的记录，再查数据库。无向关系也有重复问题：把两个人的 GUID 排好序再存，「甲和乙」与「乙和甲」就只占一条。每台设备的图谱彼此独立。修改字段时，审计记录会保留原始媒体、时间段、说话人和修改前后的值。",
            "The server looks for people and relationships only after saving the transcript. If both the text and utterance list are empty, it stops. To avoid duplicates, I strip separators and the 86 prefix from phone numbers and check unsaved entries before querying the database. Sorting the two GUIDs also makes A–B and B–A the same undirected link. Each device has its own graph. Changes are logged with the source recording, time range, speaker and old and new field values.",
          ],
        ],
      },
    ],
    limits: [
      "手机离线时可以继续录音，但实时字幕和会后转写都需要联网。上传依赖 OSS，转写和摘要由外部服务处理。",
      "The phone can record offline. Live captions and post-meeting transcription need a connection, and uploaded recordings depend on OSS and external transcription and summary services.",
    ],
    demo: "parts",
    demoAfter: 1,
  },
  {
    id: "desktop-memory",
    no: "02",
    color: "#146b61",
    cover: "tree",
    category: ["桌面应用", "Desktop"],
    period: ["2025–2026", "2025–2026"],
    stack: ["C#", "WPF", ".NET", "SQLite FTS5", "EF Core", "Microsoft Graph", "Embeddings"],
    name: ["桌面记忆助手", "Desktop memory assistant"],
    title: ["为什么搜不到「报销」？", "Why search missed a two-character word"],
    summary: [
      "明明写在邮件里，搜「报销」却找不到。原来全文索引至少要凑够三个字。我给短词加了一条检索路径，连同对话、日程和待办一起查。",
      "The email was right there, but searching for 报销 (reimbursement) missed it. My index needed at least three characters. I added a path for shorter queries across email, chats, tasks and calendar events.",
    ],
    facts: [
      [["4 类来源", "4 sources"], "对话、邮件、日程和待办可以一起搜", "One search across chats, email, calendar events and tasks"],
      [["5 条结果", "5 results"], "默认最多返回 5 条，每条摘录不超过 500 字", "Default limit per search, with up to 500 characters per excerpt"],
      ["RRF k = 60", "按名次合并关键词和语义搜索的结果", "Keyword and semantic results are combined by rank"],
    ],
    flow: [
      ["读取", "从四类来源读取记录，给每条记录分配固定标识并计算内容哈希", "Import", "Read four sources and give each entry a stable key and a content hash."],
      ["同步", "只更新有变化的记录。等所有来源同步完，再把待办和对应的日程连起来", "Sync", "Update changed entries, then link tasks to calendar events once all sources have synced."],
      ["摘要", "先更新当天的摘要，内容变了才更新当月和当年。模型不可用时就拼接原文", "Summarize", "Rebuild the day first and propagate changes to its month and year. Join the original text if the model is offline."],
      ["检索", "先按来源、时间和状态筛选，再合并关键词和语义搜索的排名", "Search", "Filter by source, time and status, then combine keyword and semantic rankings."],
    ],
    sections: [
      {
        id: "leaves",
        title: ["同一封邮件，同步两次还是一条", "Syncing the same email twice"],
        paragraphs: [
          [
            "同一封邮件今天同步一次，明天再同步一次，搜索结果里应该只有一封。我给对话记录、本地待办、日程和 Microsoft Graph 邮件各写了一个适配器。它们用来源类型和原始 ID 生成稳定的标识，取 SHA-256 的前 32 个十六进制字符做主键，邮箱和标题都不用写进键里。内容哈希没变，就不再记事件，也不重新请求摘要和向量。",
            "Syncing an email again tomorrow shouldn’t give me a second search result. I wrote adapters for JSONL chat logs, local tasks, calendars and Microsoft Graph mail. Each builds a stable key from the source type and original ID, taking the first 32 hex digits of a SHA-256 hash. That keeps addresses and subjects out of the key. If the content hash hasn’t changed, I skip the event, summary and embedding requests.",
          ],
          [
            "我还想搜到已经删掉的待办。为此，待办和日程各存两份信息：一份快照用来查现在的状态，一组带时间的事件用来回看改动。删除本身也是一条事件。至于待办和日程之间的关系，等所有来源同步完再补。只要待办里有 scheduleId，同步器就会检查它和对应日程之间的 scheduled_as 链接，不管哪边先到，最后都只留一条。",
            "I also wanted to find tasks I’d deleted. For tasks and calendar entries, I keep a snapshot of the current state and a dated history of changes, including deletions. Once all the sources have synced, I look for tasks with a scheduleId and make sure each one has exactly one scheduled_as link to its calendar entry. It doesn’t matter which arrived first.",
          ],
        ],
      },
      {
        id: "tree",
        title: ["改一条待办，要重算多少摘要？", "How far should an edit travel?"],
        paragraphs: [
          [
            "我把每条原始记录当成一片叶子，按来源、日、月、年逐层归档。时间用 UTC 存，算哪一天时换回本地时区。改一条待办，先重算当天的摘要。如果内容没变，就到此为止；变了才更新月摘要，年摘要同理。重算时最多同时处理三天或两个月，最后把各年的结果汇总到根节点。",
            "Each record is a leaf in a tree, grouped by source, day, month and year. I store timestamps in UTC but use local time to decide which day an entry belongs to. A task edit triggers a new daily summary. If the text stays the same, the work stops there. Otherwise the change can reach the month, then the year. Up to three days or two months rebuild at once before the root combines the results.",
          ],
          [
            "第一次打开应用时，历史记录可能很多。我先把原始条目写进本地索引，让搜索马上可用。要联网生成的摘要和向量，等下一轮定时同步再算。平时改待办也一样，触发 DataChange 后不用等模型回复。日摘要和月摘要如果没开模型、服务不可用或返回空内容，就先按固定顺序拼接原文。节点会记下服务和模型名称，方便以后重算。",
            "On startup I index the original entries first, so search works while the rest of the history catches up. Summaries and embeddings that need a network call wait for scheduled sync. Editing a task follows the same rule: a DataChange event doesn’t block on the model. If the model is disabled, offline or returns nothing, I join the text in a fixed order for daily and monthly summaries. I record the provider and model so I can regenerate them later.",
          ],
        ],
      },
      {
        id: "search",
        title: ["两个字，凑不出一个三元组", "Two characters can’t form a trigram"],
        paragraphs: [
          [
            "SQLite 的 FTS5 trigram 索引至少要三个连续字符。“报销”切不出三元组，直接用 MATCH 会漏掉。检索服务按词项长度分流：三个字符及以上走 FTS5，一两个字符走 LIKE，两种查询都只在来源、时间、状态过滤后的候选集里做。FTS 整个不可用时，所有词项都退回 LIKE。事件和摘要被命中时，会归到它们对应的条目上，后面当作额外的排序理由，不再单独占一条结果。",
            "SQLite's FTS5 trigram index needs at least three consecutive characters. The query 报销 cannot form a trigram, so MATCH silently misses it. The search service splits terms by length: three characters or more go to FTS5, one or two go to LIKE, and both run only against the candidate set already filtered by source, time and status. If FTS is unavailable, every term uses LIKE. Event and summary hits resolve to their owning entry and later contribute scoring reasons rather than duplicate rows.",
          ],
          [
            "配置了 embedding 时，查询向量只在本地参与排序，不会放进发给模型的上下文。全文和语义结果各自排名，再用 1/(60+rank) 做 RRF 合并，省得把 BM25 分数和余弦相似度硬放在同一个刻度上。合并完才叠加标题直接命中、时间范围、状态、日/月摘要命中和事件摘录这些离散理由。默认最多返回 5 条，每条摘录不超过 500 字；memory_get 一次最多取 3 条详情，总长度共享 5000 字的预算。",
            "When embeddings are configured, the query vector stays local and never enters the prompt. Lexical and semantic results are ranked separately, then fused with reciprocal rank fusion at 1/(60+rank), so BM25 scores and cosine similarity do not have to share one scale. Discrete boosts come afterward: title matches, time range, status, day or month summary hits and event excerpts. By default at most five hits come back, each excerpt capped at 500 characters; memory_get returns at most three details under a shared 5,000-character budget.",
          ],
        ],
      },
      {
        id: "fallback",
        title: ["关掉模型，还能搜到什么？", "What still works without a model?"],
        paragraphs: [
          [
            "问「现在还有哪些待办」，我直接查待办表。问「上次在哪儿聊过这件事」，才轮到记忆库。这也决定了服务出错时该保留什么：模型没响应就拼接原文，没有向量就只搜关键词，Graph 没登录就只跳过邮件。同步任务一次只跑一轮，某个来源报错会单独记录，不耽误其他来源。",
            "For “What’s still on my list?” I query the task table directly. For “Where did we discuss this?” I search the history. That distinction helps when a service fails. I can join text instead of generating a summary, search by keyword without embeddings or skip email if Graph is signed out. Only one sync runs at a time, and a failure in one source doesn’t stop the others.",
          ],
          [
            "记忆库里的邮件只留主题、发件人、正文预览和摘要，不存附件，也不长期保存完整正文；当前会话仍然整段发给模型，不经过记忆树。测试覆盖短词、关闭 FTS、只用语义、混合排序、条数上限和结构化过滤，也覆盖同步幂等和摘要树的脏标记传播。这些测试检查的是接口行为和降级路径，不判断模型写的摘要是否准确。",
            "For email, I keep the subject, sender, a preview and a summary. I don’t store attachments or retain the full body. The current chat session is still sent whole to the model and bypasses the memory tree. Tests cover short terms, disabled FTS, semantic-only fallback, hybrid ranking, result limits and structured filters, as well as sync idempotency and dirty propagation in the tree. They verify interface behavior and fallback paths, not the quality of summaries over time.",
          ],
        ],
      },
    ],
    limits: [
      "目前只搜这四类来源。摘要可能漏掉关键细节，模型也可能理解错。每条结果都保留来源，方便回到原文核对。",
      "Search covers these four sources only. A summary can omit details or misread the original, so each hit includes a source you can check.",
    ],
    demo: "memory",
    demoAfter: 2,
  },
  {
    id: "agent-console",
    no: "03",
    color: "#394b91",
    cover: "terminal",
    category: ["开发工具", "Dev tools"],
    period: ["2026", "2026"],
    stack: [".NET", "Kotlin", "ASP.NET Core", "SQLite", "WebSocket", "Jetpack Compose", "pi RPC"],
    name: ["跨端编程助手", "Agent console"],
    title: ["电脑跑任务，手机看进度", "Following a coding agent from my phone"],
    summary: [
      "我想出门后也能看见编程助手的进度，又不想把整个项目搬到手机上。任务留在电脑上跑，手机重连时按序号补读消息。离线太久，就直接取回当前状态。",
      "I wanted to check on a coding task away from my desk without copying the project to my phone. The agent stays on my computer. When the phone reconnects, it requests missed events or reloads the current session if the history has expired.",
    ],
    facts: [
      [["1,024 条", "1,024 events"], "服务器只保留最近的事件，重启后清空", "Replay history held in memory until the server restarts"],
      [["1 台设备", "1 controller"], "多台设备能同时看，只有一台能操作", "Several devices can follow a session, but only one can act"],
      ["afterSeq", "从上次读到的序号之后继续，不重跑任务", "Request only the events after the last one the phone saw"],
    ],
    flow: [
      ["工作区", "Workspace 管边界和默认配置，Session 保留长期上下文", "Workspace", "A workspace holds boundaries and defaults; a session keeps long-lived context"],
      ["执行", "每接受一个请求就新建 Run，由本机托管的代理进程执行", "Run", "Each accepted request creates a run handled by a locally hosted agent process"],
      ["广播", "工作进程事件写入内存回放缓冲，再按订阅过滤推给设备和 CLI", "Stream", "Worker events enter the replay buffer and reach subscribed devices and the CLI"],
      ["重连", "按序号补读消息。消息已经过期时，重新读取会话状态并订阅后续事件", "Reconnect", "Request missed events in order. If the history has expired, refresh the session and subscribe again."],
    ],
    sections: [
      {
        id: "plane",
        title: ["换的是屏幕，任务留在原地", "Switching screens without moving the job"],
        paragraphs: [
          [
            "我从电脑切到手机时，真正需要换的只有连接和控制权。代码目录和编程助手都留在原来的电脑上，助手通过 pi --mode rpc 在独立进程里执行任务。.NET 服务负责启动和管理进程，用 SQLite 保存状态。命令行和 Android 应用都通过 HTTP 和 WebSocket 访问它，不用去读助手的会话文件。",
            "When I switch to my phone, only the connection and control need to move. The project directory and the agent stay on my computer, where pi --mode rpc runs in a separate process. A .NET service manages that process and stores state in SQLite. Both the CLI and the Android app use its HTTP and WebSocket interfaces rather than opening the agent’s session files.",
          ],
          [
            "一次任务失败后重新尝试，时间线上应该多一条记录吗？我用三个对象来区分：Workspace 定义工作目录和默认配置，Session 保存多轮对话的上下文，Run 记录一次执行。服务端每接受一个新请求就创建一个 Run。编程助手自己重试仍算同一次执行，直到收到最后的 agent_end 或 agent_settled 才结束。",
            "Does a retry count as a new task? I use three objects to make that distinction. A workspace holds the project boundaries and defaults. A session keeps the conversation across turns. A run starts with each accepted prompt or dispatch. Retries inside the agent still belong to that run, which ends only with the final agent_end or agent_settled event.",
          ],
        ],
      },
      {
        id: "timeline",
        title: ["一条工具调用只占一行", "One row per tool call"],
        paragraphs: [
          [
            "事件带单调递增的 seq。Android 的 reducer 按两种方式折叠：stream.text.delta 是文字增量，追加到当前 run 最后一条助手消息后面；stream.tool.start、update、end 用 toolCallId 找到原来的行，更新状态、摘要或输出。run.accepted 把对应的待发送输入标成已接受；seq 不大于当前值的事件直接忽略。重连补读和实时推送混在一起时，同一段文字也不会出现两次。",
            "Events carry a monotonically increasing seq. The Android reducer folds two shapes differently: stream.text.delta appends to the last assistant message of the current run, while stream.tool.start, update and end locate an existing row by toolCallId and update its status, summary or output. run.accepted marks the matching pending input as accepted, and any event at or below the current seq is ignored. Replay and live delivery can interleave without duplicating a fragment.",
          ],
          [
            "reducer 输出不可变的时间线状态，再通过 StateFlow 交给 Compose。工具调用有 Running、Succeeded、Failed 三个状态；扩展 UI 请求单独挂在 pendingExtensionRequest 上，等用户响应或控制设备变了再清掉。列表状态不藏在可变集合里，每来一条事件就生成一份新状态。读屏、旋转屏幕和进程恢复因此看到的是同一条确定的时间线。",
            "The reducer returns an immutable timeline state and publishes it through StateFlow to Compose. Tool calls move through Running, Succeeded and Failed. A pending extension UI request lives on its own field until a response arrives or the controller changes. No mutable list hides in the UI layer: every event produces a new state, so screen readers, rotation and recovery all observe the same deterministic timeline.",
          ],
        ],
      },
      {
        id: "replay",
        title: ["补发的消息被实时消息抢了先", "When live events overtake replay"],
        paragraphs: [
          [
            "服务端在内存里保留最近 1,024 条事件。手机订阅时选好要看的会话、任务和设备，再用 afterSeq 告诉服务端上次读到了哪里。订阅那一刻的最新序号就是补发的上限。服务端一边筛选和补发旧消息，一边接收实时事件。两边共用一把发送锁，避免同时往同一个 WebSocket 写数据。",
            "The server keeps the last 1,024 events in memory. The phone subscribes to the sessions, runs and devices it needs, passing the last sequence it saw as afterSeq. The newest sequence at subscription time sets the upper bound for replay. The replay and live streams share a send lock so they can’t write to the WebSocket at the same time.",
          ],
          [
            "这里还有个没解决的时序问题。假设手机刚读完第 12 条，正等服务器补发 13 到 15。此时第 16 条到了，实时推送可能先拿到发送锁。手机收到 16 后，就会把迟到的 13、14、15 当成重复消息丢掉。现有测试是在补发结束后才追加新事件，没测到这种交错。可以等补发结束再放行实时消息，也可以让两路共用一个按序号排列的队列。",
            "There’s a race I haven’t fixed. Say the phone has seen event 12 and asks for 13 through 15. If live event 16 gets the send lock first, the phone advances to 16 and discards the late arrivals as duplicates. My tests add live events only after replay finishes. I could hold live delivery until replay ends, or put both streams through one queue ordered by sequence.",
          ],
          [
            "如果 afterSeq 比窗口里最早的事件还旧，服务端不拼残缺的历史，直接返回 REPLAY_UNAVAILABLE，并带上最早和最新的序号。Android 收到后把本地游标推到最新，走 HTTP 重新读会话详情，再用新游标订阅实时流。这样能拿到当前状态，但拿不回离线期间每一步的变化；内存事件缓冲在 daemon 重启后也会清空。",
            "If afterSeq predates the oldest retained event, the server does not piece together a partial history. It returns REPLAY_UNAVAILABLE with the oldest and latest available sequences. Android advances its local cursor to the latest sequence, reloads session detail over HTTP and resubscribes to the live stream. That recovers current state, not every intermediate update from the offline period, and the in-memory buffer is lost when the daemon restarts.",
          ],
        ],
      },
      {
        id: "control",
        title: ["谁能接手这个会话？", "Who gets to control the session?"],
        paragraphs: [
          [
            "多台设备可以同时看一个会话，但同一时间只认一个有效 controller。claim 时如果没人控制，或者控制者就是自己，就拿到或刷新归属；如果控制者是另一台设备，只有对方被撤销、离线或心跳超时，才能接管。归属变了会发 session.controller.changed，原控制端能看到控制权转走。谁在操作由服务端的状态和超时规则判定，界面不用猜。",
            "Several devices may watch a session, but only one controller is valid at a time. A claim succeeds when nobody controls the session or the caller already does; another device can take over only if the current controller is revoked, offline or past its heartbeat limit. Ownership changes are emitted as session.controller.changed, so the previous controller sees the transfer. The server's state and timeout rules decide who may act, without the UI guessing.",
          ],
          [
            "有些操作只该在一台设备上出现，比如等待用户确认的弹窗。带 targetDeviceId 的 extension_ui.request 只发往对应设备，订阅也需要 events:subscribe 权限。收到自然语言指令时，路由进程先建议发给哪个会话，后台服务核对后再转给 Main 或指定会话。定时任务连续失败时，重试间隔会增加到 5 至 60 分钟，已经排好的任务不会提前执行。",
            "Some prompts, such as a confirmation dialog, belong on one device. An extension_ui.request with a targetDeviceId goes only to that device, and the subscription needs the events:subscribe scope. For a natural-language request, a routing worker suggests a destination. The daemon validates it and forwards the request to Main or a specific session. Failed scheduled jobs back off by five to sixty minutes, never moving an existing schedule earlier.",
          ],
        ],
      },
    ],
    limits: [
      "重启服务后，SQLite 和会话文件还在，最近的事件却会清空。手机可以重新读取当前状态，没法还原中间每一步。运行中的任务也不能迁到另一台电脑。",
      "SQLite and the session files survive a restart, but the replay buffer doesn’t. The phone can reload the current state, not reconstruct every missed step. Running jobs can’t move to a different computer.",
    ],
    demo: "cursor",
    demoAfter: 2,
  },
  {
    id: "keyword-radar",
    no: "04",
    color: "#9a6b1f",
    cover: "radar",
    category: ["数据分析", "Analytics"],
    period: ["2026", "2026"],
    stack: [".NET", "C#", "SQLite", "Playwright", "Google Ads / Trends", "Search Console", "pi RPC"],
    name: ["关键词雷达", "Keyword radar"],
    title: ["这个关键词，值得花半天做个网站吗？", "Is this search term worth half a day?"],
    summary: [
      "做一个小工具前，我先查有多少人搜、首页有哪些对手，再算一次访问要花多少钱。没查到搜索量和搜索量为零，足以让我做出两个不同的决定。",
      "Before I build a web tool, I check demand, look at who ranks on the first page and estimate the cost of a visit. A search volume of zero can rule out an idea. A missing reading means I need to check again.",
    ],
    facts: [
      [["4 项评分", "4 factors"], "竞争机会 35%、新鲜度 25%、变现潜力 25%、需求 15%", "Competition 35%, freshness 25%, revenue potential 25%, demand 15%"],
      [["12 条规则", "12 vetoes"], "打分前先排除法律风险、工时过长等情况", "A legal risk or an excessive build estimate can rule out a term before scoring"],
      [["6 种情形", "6 scenarios"], "三档点击率，每次访问调用一到两次 API，至少四种情形要过关", "Three click-through rates and two API usage levels. At least four combinations must pass"],
    ],
    flow: [
      ["找词", "从搜索建议和已有排名中收集关键词。模型推荐的词要先在自动补全里查得到", "Discover", "Collect phrases from search suggestions and rankings. Check model suggestions against autocomplete."],
      ["测需求", "还没判定的词合并成一次 Ads 批量查询；缺数据算未测，返回零算测量结果", "Measure", "Undecided phrases share one Ads batch; missing volume stays unmeasured while a returned zero is a measurement"],
      ["看竞争", "逐个查看首页竞争对手、域名年龄、同名 .com 和开发难度，并记下数据来源", "Compare", "Check first-page competitors, domain age, exact-match .com availability and build effort. Record the source of each estimate."],
      ["判定", "硬否决在前，四因子在后；结果只会是 Build、Watch、Unmeasured 或 Reject", "Decide", "Vetoes first, factors second; the outcome is Build, Watch, Unmeasured or Reject"],
    ],
    sections: [
      {
        id: "unknown",
        title: ["没查到和零次搜索，差别在哪？", "Zero searches or no reading?"],
        paragraphs: [
          [
            "假设我查了一个词，Google Ads 返回每月 0 次搜索。按我的收入估算，这个页面赚不到钱，可以直接排除。可如果是接口超时呢？把它也记成 0，就会错杀一个还没测过的想法。所以除了关键词本身，几乎所有输入都允许留空。缺搜索量时我把它标成 Unmeasured，留到下一批再查。",
            "If Google Ads reports zero monthly searches, my revenue estimate is zero and I can rule out the page. If the request times out, storing a zero would throw away an idea I haven’t measured yet. That’s why almost every input except the phrase itself can be null. Missing search volume gets an Unmeasured label and another try in the next batch.",
          ],
          [
            "有些常见指标也会缺。KGR 要同时测到供给量和搜索量，KDROI 需要关键词难度；没有 KD 就写 n/a，不拿别的数字顶上。KGR 的供给量口径和最早设想的不一样，卡片上会标出 supply 的来源。常量和权重都放在纯函数评分模块里，注释写清来源和适用条件；输入、判断和得分分开存，以后改了规则，还能拿旧输入重算，看哪些结论翻了。",
            "Other familiar metrics may be absent too. KGR needs both supply and volume; KDROI needs keyword difficulty and otherwise reports n/a instead of substituting another number. When the supply probe differs from the original definition, the card names its source. Constants and weights live in the pure scoring module with comments about origin and scope. Inputs, judgments and scores are stored separately, so changed rules can be replayed over old inputs to see which verdicts flip.",
          ],
        ],
      },
      {
        id: "entry",
        title: ["先找出有人搜的词", "Finding phrases people actually search for"],
        paragraphs: [
          [
            "早期候选里有很多靠模型“猜一个工具词”的结果，真的有人搜索的很少。现在发现层先信 Google 已有的数据：关键词建议按 1,500–25,000 的搜索量带筛，要求关键词难度不超过 25、CPC 不低于 0.30，再按难度从低到高取；Trends 的相关查询，以及新站已经拿到排名的词，也会回流。模型还可以提词，但先得通过免费的 Google 下拉确认，过不了就不花 Ads 额度。",
            "Earlier runs produced many model-guessed tool phrases, few of which had real search demand. Discovery now starts with data Google already holds: keyword suggestions are filtered into a 1,500–25,000 volume band with difficulty at most 25 and CPC at least 0.30, ordered by difficulty rather than volume; related Trends queries and phrases already ranking for young sites flow back as well. The model may still propose a phrase, but it has to pass free autocomplete confirmation before spending Ads budget.",
          ],
          [
            "另一些入口不用模型去理解页面。工具站的 sitemap 里有很多由用户搜索词拼出来的 URL；把 slug 还原成短语，过一遍下拉确认和词表拦截，就能直接进搜索词池。作业单和题干式的问句在早期就会被丢掉，免得把“求总体均值”当成计算器需求。分数算得再细，也救不了一个没人搜的词，所以入口这几道检查比权重更重要。",
            "Some sources need no model interpretation at all. Tool-site sitemaps contain URLs made from search phrases. Turning a slug back into a phrase, passing autocomplete and vocabulary checks, and adding it to the pool costs nothing. Homework prompts and task instructions are dropped early so “find the population mean” is not mistaken for calculator demand. No scoring formula can rescue a term nobody searches, which is why these intake checks matter more than weights.",
          ],
        ],
      },
      {
        id: "gates",
        title: ["哪些条件能否决一个高分词？", "What can rule out a high score?"],
        paragraphs: [
          [
            "分数只用四个因子：可赢性 0.35、新鲜度 0.25、变现 0.25、需求 0.15。需求不是搜索量越大分越高，它是一条分段曲线：中等规模最合适，超过市场容量上限的大词反而会掉分。可赢性也要看证据：域名注册不到一年记 1 分，一到十年或读不到注册日期记 0.25 分，强域名和老站记 0 分；没读过首页，这一项就留空，不能靠默认值凑出一个 Build。",
            "The score has four factors: winnability 0.35, freshness 0.25, monetization 0.25 and demand 0.15. Demand is not monotonic: it uses a segmented curve where mid-sized terms fit best and terms beyond the market ceiling lose points. Winnability needs evidence too. A domain registered under a year counts as one, one to ten years or an unknown registration date counts as 0.25, and strong or long-established domains count as zero. If page one was never read, the whole factor stays unmeasured instead of defaulting into a Build.",
          ],
          [
            "一个只用一次的查询工具，不能按每个用户都会订阅来算收入。我按工具类型估计每次访问的成本，再用 1%、3%、10% 三档点击率，分别试算每次调用一回或两回 API 的情况。六种里至少四种算得过来，才考虑开发。打分前还有 12 条否决规则。比如预计工时超过 12 小时，或准备购买的 API 已经由供应商自己做成工具排在首页，我就放弃这个词。没查到的数据既不触发否决，也不能当作通过。",
            "A one-off lookup shouldn’t earn imaginary subscription revenue. I estimate costs by tool type, then try one or two API calls per visit at click-through rates of 1%, 3% and 10%. At least four of the six scenarios must work. Twelve rules can reject the idea before scoring even starts. Two examples: the build would take more than twelve hours, or the API provider already ranks on page one with its own tool. Missing data counts as neither a veto nor a pass.",
          ],
        ],
      },
      {
        id: "loop",
        title: ["把当初的预测和上线结果放在一起", "Checking predictions against real traffic"],
        paragraphs: [
          [
            "上线后，我把网站和当初的预测分、搜索词、最早发现它的渠道记在一起。第 7、14、30 天分别追加一条结果，不覆盖之前的记录。Search Console 里意外带来曝光的词会成为新的候选。两周前发现的词，我也会回到 Trends 查一遍，按最早的来源统计命中率。这样回头看时，选错的词也在账上。",
            "When a site goes live, I save the original score, phrase and discovery source. I append results on days 7, 14 and 30 so the early numbers stay visible. Unexpected impressions in Search Console give me new phrases to test. I also check two-week-old suggestions against Trends and tally hits by their first source. That way the misses are still in the record.",
          ],
          [
            "我给自己定了个规矩：样本攒够二十个之前，不加第五个评分因子。要改规则，先拿旧数据重算，看看哪些词会改变结论。如果排名和实际表现一直对不上，就先去掉影响最大的因子。要是连续两周没上线新站，或者上线几周都没有曝光，我就先回去做页面，暂停调分。",
            "I won’t add a fifth factor until I have at least twenty examples. Before changing a rule, I replay old inputs and see which decisions would flip. If rankings keep missing the mark, I’ll try removing the most influential factor. Two weeks without shipping a site, or several weeks with no impressions, is my cue to work on the pages instead of the scoring formula.",
          ],
        ],
      },
    ],
    limits: [
      "这些规则是为我一个人半天能做完的小工具定的。换个市场，流量和成本的假设都要重新验证。分数只帮我决定先试哪个想法。",
      "I use these rules for tools I can build in half a day. A different market needs its own traffic and cost assumptions. The score only helps me decide what to try first.",
    ],
    demo: "radar",
    demoAfter: 2,
  },
  {
    id: "audio-studio",
    no: "05",
    color: "#993b30",
    cover: "tracks",
    category: ["音视频", "Audio"],
    period: ["2020–2021", "2020–2021"],
    stack: ["Java", "C++", "Android", "JNI", "AudioRecord", "AudioTrack", "Superpowered", "AAC"],
    name: ["多轨录音棚", "Multitrack studio"],
    title: ["多加一条空轨，音量怎么变小了？", "Why a silent track made the mix quieter"],
    summary: [
      "我在 Android 上做了个多轨录音棚，能跟着伴奏录人声、加混响、导出 AAC。混音时我把所有轨道取了平均，连没出声的那条也算了进去。",
      "I built an Android studio to record vocals over a backing track, add reverb and export AAC. Then I noticed that adding an empty track made the whole mix quieter. My mixer was dividing by the number of tracks, including the silent one.",
    ],
    facts: [
      ["44.1 kHz", "录音格式为 16 位单声道 PCM", "Recording format: 16-bit mono PCM"],
      [["5 + 1 轨", "5 + 1 tracks"], "最多录五轨，另留一轨给节拍器", "Up to five recorded tracks and a separate metronome"],
      [["17 种预设", "17 presets"], "组合压缩、均衡、滤波、回声和混响效果", "Different combinations of compression, EQ, filters, echo and reverb"],
    ],
    flow: [
      ["录音", "AudioRecord 跳过校准帧，按 44.1 kHz 单声道写 PCM，停止时补 WAV 头", "Record", "AudioRecord skips calibration frames, writes mono PCM at 44.1 kHz and backfills the WAV header"],
      ["加效果", "每个轨道的素材单独进 C++ 效果链，输出对应的处理 WAV", "Render", "Each track's audio enters a C++ effect chain and becomes its own processed WAV"],
      ["预听", "按同一帧长读多路 WAV，读完后补零，叠加节拍并交给 AudioTrack", "Preview", "Fixed-size blocks are read from every WAV, padded after EOF, mixed with the beat and sent to AudioTrack"],
      ["导出", "导出线程平均混音所有轨道，再把 PCM 编码成带 ADTS 头的 AAC", "Export", "An export thread averages all tracks and encodes the PCM into AAC with ADTS headers"],
    ],
    sections: [
      {
        id: "record",
        title: ["怎样让新录的人声跟上节拍", "Lining up a new take with the beat"],
        paragraphs: [
          [
            "录音器按 44.1 kHz、单声道、16-bit 打开 AudioRecord，先读掉一段可配置的校准数据，再从干净的部分开始写文件。录制线程直接往输出文件后面追加 PCM；停止时回到文件开头，用最终长度算出 RIFF 和 data 块大小，把 44 字节的 WAV 头覆盖上去。整个过程不用先写临时文件。代价是停止前文件头不完整，播放器要等停止后才能读。",
            "The recorder opens AudioRecord at 44.1 kHz, mono, 16-bit, discards a configurable calibration prefix and writes from the clean samples onward. The capture thread appends PCM directly; on stop, a random-access write returns to byte zero, computes RIFF and data sizes from the final file length and writes a 44-byte WAV header over the placeholder region. No temporary file is needed, though the file is not playable until that header is written.",
          ],
          [
            "多轨靠节拍对齐。节拍数据按项目速度和拍号提前生成，预听时用 totalPlayBytes 对节拍数组取模，循环填进每一帧；新录音开始的第一帧和预听线程通过 CyclicBarrier 对齐。少一条轨时预听照常继续，缺的那一路补等长的零。正在录的轨不参加旧的预听混合，免得刚录进去的声音又延迟一遍从麦克风放出来。",
            "Tracks align to a generated click. Beat bytes are rendered from project tempo and meter; preview indexes them modulo totalPlayBytes so the click wraps continuously. The first frame of a new recording and the playback thread meet at a CyclicBarrier. Missing or muted tracks do not end preview: their slot receives a zero block of equal length. While a track is recording, it is left out of the old preview mix so the incoming take is not delayed back through the output.",
          ],
        ],
      },
      {
        id: "effects",
        title: ["只改人声，就只渲染人声", "Rendering one track at a time"],
        paragraphs: [
          [
            "轨道和效果选择在 Java 层管，采样处理交给 C++。原生入口接收输入文件、输出 WAV 路径、模板编号和音量；C++ 侧用 Superpowered 解码成浮点缓冲，再按模板依次接上压缩器、三频均衡、高通或带通滤波、回声和混响，最后乘上音量写成新的 WAV。压缩器的阈值、比率、启动和释放时间，混响的 roomSize、pre-delay、wet，以及均衡的低中高频增益，都写在对应的 case 分支里。",
            "Java owns tracks and effect choices; sample processing happens in C++. The native entry point takes an input file, output WAV path, template id and volume. Native code decodes with Superpowered into a float buffer, builds the preset's compressor, three-band EQ, high-pass or band-pass filter, echo and reverb in order, applies volume and writes a new WAV. Thresholds, ratios, attack and release times, room size, pre-delay, wet level and EQ gains live in explicit switch branches.",
          ],
          [
            "处理是按轨离线渲染，没有一条贯穿整个录制的实时效果总线。改人声混响时，伴奏轨的 WAV 不用重算；切回预听，播放线程读的就是已经渲染好的文件。17 个模板覆盖人声、吉他、鼓和部分成品音色，适合这个原型的使用方式，也划出了它的边界：参数写死在 C++ 里，用户调不了每个旋钮；原生库的示例授权得换掉，这份工程不能直接拿去上架。",
            "Processing is an offline render per track, not a live effect bus across the whole session. Changing reverb on a vocal does not re-render the backing track; preview simply reads the processed file. The seventeen presets cover vocal, guitar, drum and full-mix patches suited to this prototype, and also mark its limits: parameters are hard-coded in C++, users cannot fine-tune each stage, and the native library's sample license string must be replaced before anything ships. The project is a working audio prototype, not a finished store app.",
          ],
        ],
      },
      {
        id: "mix",
        title: ["静音轨也算进了分母", "Why silence counts in the average"],
        paragraphs: [
          [
            "预听时，播放线程给每条轨留一个输入流，跳过 44 字节的文件头。每一轮从每条流读固定字节数；读完就标记结束，后面每轮补零，静音轨也换成零块。节拍单独占最后一路，按当前播放的字节数取模循环。所有等长块进混音函数，转成 16-bit 样本后逐点相加，再除以轨道数。只要还有一路没结束，循环就接着跑。",
            "For preview, the playback thread keeps one stream per track positioned past the 44-byte WAV header. Each iteration reads a fixed number of bytes; a stream at EOF is marked done and later rounds receive zeros, as does a muted track. The click occupies a final lane and wraps using the played byte offset. Equal-length blocks enter the mixer, are read as 16-bit samples, summed per sample and divided by the number of lanes. The loop continues until every lane has ended.",
          ],
          [
            "假设三条轨道里只有人声在响。某一刻它的采样值是 900，另外两条都是 0，混出来就只剩 300。再加一条空轨，结果变成 225。取平均能避免直接相加时溢出，代价就是静音轨也会拉低音量。导出时我也用这个混音器，把所有 WAV 混成临时 PCM 文件。不过导出会读完整的轨道列表，预听时按下的静音键并不会把那条轨从导出文件里去掉。",
            "Take three tracks with only the vocal playing. If one vocal sample is 900 and the other two samples are zero, the mix comes out at 300. Add a fourth, empty track and it falls to 225. Averaging keeps the output in range but lets silence turn down the mix. Export uses the same mixer to combine the WAV files into temporary PCM. It reads every track, even the ones I muted during preview.",
          ],
        ],
      },
      {
        id: "export",
        title: ["从混好的音轨导出 AAC", "Encoding the mix as AAC"],
        paragraphs: [
          [
            "混音完成后，编码器创建 audio/mp4a-latm 编解码器，配置成 128 kbps、双声道、44.1 kHz、AAC LC，然后循环往 MediaCodec 的输入输出队列喂数据。输出缓冲会跳过 codec config 包，每个有数据的包前面补 7 字节 ADTS 头，再写到用户选的文件。时间戳按累计样本数换算，和每次块的大小无关。",
            "After mixing, the AAC encoder creates an audio/mp4a-latm codec at 128 kbps, two channels, 44.1 kHz and AAC LC, then pumps MediaCodec's input and output buffers. Codec-config packets are skipped; each data packet gets a seven-byte ADTS header before being written to the caller's output stream. Presentation timestamps are derived from accumulated sample count rather than buffer size.",
          ],
          [
            "整首歌要先逐轨渲染，混成一个临时文件，最后才能编码。为了防止重复导出，我给界面加了加载框。录一小段时没觉得有什么，工程一长，等待就很明显：这一步只能在前台跑，既没法暂停或取消，中途退出也不能接着上次的进度继续。",
            "Export renders each track, mixes the entire song into a temporary file and only then starts encoding. I used a loading dialog to prevent duplicate exports. That’s fine for a short take, but a long session ties up the app. There’s no background queue, pause or cancel button, and an interrupted export has to start over.",
          ],
        ],
      },
    ],
    limits: [
      "这是我早期做的 Android 原型。效果参数写在 C++ 里，不能逐项调节。工程还不支持多轨撤销或重启恢复，原生音频库的示例授权也不能用于正式发布。",
      "This early Android prototype has fixed effect presets, no multitrack undo and no recovery after a restart. The native audio library would also need a production license before release.",
    ],
    demo: "mix",
    demoAfter: 2,
  },
  {
    id: "device-companion",
    no: "06",
    color: "#a36b23",
    cover: "signal",
    category: ["智能硬件", "Hardware"],
    period: ["2026", "2026"],
    stack: ["Kotlin", "Bluetooth LE", "BluFi", "Coroutines", "StateFlow", "OTA"],
    name: ["随身设备助手", "Device companion"],
    title: ["蓝牙连上了，为什么耳机还没声音？", "Bluetooth is connected. Where’s the sound?"],
    summary: [
      "手机能和设备通信时，设备可能还没拿到 IP，耳机也可能没配对。我把这些状态分开显示。升级固件时，进度条只计算设备确认收到的字节。",
      "A Bluetooth connection tells me the phone can reach the device. It tells me nothing about Wi-Fi or the headset. I show their states separately and count only confirmed bytes in the firmware progress bar.",
    ],
    facts: [
      ["30 s / 15 s", "连接超时和普通请求超时，安全协商单独给 45 s", "Connect and request timeouts, with 45 seconds for security negotiation"],
      ["64–8192 B", "设备在固件传输开始时协商出的分块范围", "Chunk-size range negotiated by the device at the start of a transfer"],
      ["20 B", "MTU 协商失败时回退的 BluFi 负载长度", "Fallback BluFi payload length when MTU negotiation fails"],
    ],
    flow: [
      ["连接", "手机通过 BLE 连上设备，再分别查询 Wi-Fi 和耳机的连接状态", "Connect", "Open a BLE link, then check Wi-Fi and headset status separately."],
      ["请求", "回调完成 CompletableDeferred，互斥锁把操作串行化", "Request", "Callbacks complete deferred values, and a mutex serializes operations"],
      ["配网", "写入 Wi-Fi 凭据后轮询终端状态，允许短暂失败和波动", "Provision", "Write Wi-Fi credentials, then poll for a terminal state with grace for transient failures"],
      ["升级", "begin 带总长和 SHA-256；分片带偏移发送；end 单独确认", "Update", "Begin carries size and SHA-256; chunks carry offsets; end is acknowledged separately"],
    ],
    sections: [
      {
        id: "states",
        title: ["手机、设备和耳机各连到了哪一步？", "Tracking each connection separately"],
        paragraphs: [
          [
            "手机明明显示「已连接」，耳机里却没有声音。这里连上的其实是手机和设备之间的 BLE 链路，设备可能还没连上 Wi-Fi，甚至还没配对耳机。我把蓝牙连接、设备状态、耳机和固件升级拆开记录。界面从同一个 StateFlow 读取数据，分别显示每一步，连「正在连接」和「连上了但还没有 IP」也分开标注。",
            "The phone says “connected,” but the headset is silent. The status refers to the BLE link between the phone and the device. The device might still be joining Wi-Fi or waiting to pair with the headset. I track the link, device, headset and update separately. The UI reads one StateFlow but shows each status on its own, even distinguishing “connecting” from “connected, waiting for an IP address.”",
          ],
          [
            "配网时，设备偶尔会先报一次失败，紧接着又连上了。如果界面立刻弹出错误，用户可能刚点重试，设备就拿到了 IP。我把等待时间设为最多 20 秒，记下设备是否进入过「正在连接」，连续失败达到阈值才提示失败。部分旧固件第一次查询 Wi-Fi 状态会超时或返回权限错误，客户端会按需完成安全协商，再试一次扩展请求。",
            "During Wi-Fi setup, the device can report a failure just before it connects. Show an error immediately and the user might tap Retry as the IP address arrives. I poll for up to 20 seconds, track whether the device has entered the connecting state and wait for consecutive failures before reporting an error. If an older device times out or denies the first status query, the client can negotiate security and retry the extended request.",
          ],
        ],
      },
      {
        id: "bridge",
        title: ["把蓝牙回调交给正确的请求", "Matching callbacks to requests"],
        paragraphs: [
          [
            "BluFi 的回调来自 GATT 线程和主线程，调用方却是协程。蓝牙会话层在发请求前创建一个 CompletableDeferred，挂在 version、status、scan、configure 或 negotiate 对应的槽上，回调来了再把它完成。整个操作由 Mutex 串行化，免得前一个请求的响应被后一个请求的槽收走；每次等待都有超时：连接 30 秒，普通请求 15 秒，安全协商 45 秒。",
            "BluFi callbacks arrive on GATT and main threads, while callers are coroutines. The BLE session layer creates a CompletableDeferred before sending each request, stores it in the slot for version, status, scan, configure or negotiation, and completes it from the callback. A Mutex serializes operations so a late reply cannot be consumed by the wrong request. Every wait has a timeout: 30 seconds for connect, 15 for ordinary requests, 45 for security negotiation.",
          ],
          [
            "自定义请求会收到两次回调。第一次只说明设备收到了数据，第二次才告诉我操作是否成功。客户端为每个请求分配递增的 requestId，分开等待回执和结果，用编号核对返回的数据。蓝牙一断，所有还在等待的协程都会收到异常，缓存的版本和连接状态也随之清空。如果只是 MTU 协商失败，客户端会把 BluFi 负载调回 20 字节，继续通信。",
            "Custom requests have two callbacks. The first confirms that the device received the frame. Only the second tells me whether the operation worked. The client assigns a new requestId, waits separately for the acknowledgement and result, and checks the ID on the reply. A disconnect wakes pending coroutines with an exception and clears cached version and connection state. If only MTU negotiation fails, the client can still use 20-byte BluFi payloads.",
          ],
        ],
      },
      {
        id: "ota",
        title: ["进度条该在哪一刻前进？", "When should the progress bar move?"],
        paragraphs: [
          [
            "通过 BLE 传固件时，客户端先发 begin，带上固件总长度和 SHA-256。设备回一个最大分块大小，范围卡在 64 到 8192 字节。之后从 offset 0 开始循环，每块把偏移和字节写进自定义帧；收到成功确认、检查完业务码，才发下一块。进度按确认过的 end 更新，不会出现“已经发出去、设备却没写进去”的虚高进度。",
            "For firmware over BLE, the client sends begin with total length and SHA-256. The device replies with a maximum chunk size, clamped to 64–8192 bytes. The loop starts at offset zero and sends each slice with its offset in a custom frame. The next slice is not sent until the current one is acknowledged and its business code checked. Progress advances to the acknowledged end, so bytes merely written to the radio stack are not counted as stored.",
          ],
          [
            "设备忙时会返回 Busy，请求层按 500、1000、2000 毫秒退避，最多再试三次；错误响应里还能读出存储不足、校验不匹配、Flash 写入失败或大小非法等原因。所有分片发完后，还有一个单独的 end 命令，设备在那里做校验和切换，成功了才算传完。协议留了 offset，本来可以续传，但当前客户端没有跨重连恢复：取消或断线会发 abort，下次从零开始。",
            "A busy device returns a Busy code; the request layer waits 500, 1,000 and 2,000 ms across at most three extra attempts. Error payloads can distinguish insufficient storage, checksum mismatch, flash failure and an invalid size. After the last chunk there is a separate end command, where the device verifies and switches; only its acknowledgement marks the transfer complete. Offsets would allow resumption, but this client has no cross-reconnect resume yet: cancellation or a dropped link sends abort and the next attempt starts from zero.",
          ],
        ],
      },
      {
        id: "fallback",
        title: ["旧固件也要能配网", "Keeping Wi-Fi setup working on older devices"],
        paragraphs: [
          [
            "状态查询、耳机扫描、OTA 控制和 BLE 固件传输这些扩展能力都走自定义 TLV 帧，但刚连上时不能假设设备一定支持。仓库里同时保留了标准 BluFi 的版本、状态、Wi-Fi 扫描和配网流程：自定义探测失败，状态就退回标准响应；需要加密的扩展请求遇到权限错误，就先协商安全再重试。这样固件可以慢慢升级，旧设备也不会因为新命令超时而连基本配网都做不了。",
            "Extended capabilities such as rich status, headset scanning, OTA control and BLE firmware transfer use custom TLV frames. On a fresh connection, the client cannot assume those commands exist. The repository keeps standard BluFi version, status, Wi-Fi scan and provisioning flows alongside them. If a custom probe fails, status falls back to the standard response; if an encrypted extension gets a permission error, the client negotiates security and tries again. That layering lets firmware evolve without breaking basic provisioning on older devices.",
          ],
          [
            "每发一块就等一次回执，排查问题方便了，传输速度却慢了下来。加上 BLE 连接间隔、MTU 和 Android 后台限制，固件越大，用户要让应用留在前台的时间就越长。下一步我想先解决断点续传，这需要手机和固件都能记住并核对最后一次确认的位置。",
            "Waiting for each acknowledgement makes errors easier to locate, but it slows the transfer down. The BLE connection interval, MTU and Android background limits all affect how long the user must keep the app open. I’d start with resumable transfers. Both the phone and the firmware would need to agree on the last confirmed offset.",
          ],
        ],
      },
    ],
    limits: [
      "客户端只能显示设备报告的结果。耳机能否播放、升级失败后能否回滚，都取决于固件。当前版本传固件时一旦断开蓝牙，下次仍要从头开始。",
      "The app can show what the device reports. Headset playback and rollback after a failed update depend on the firmware. A dropped BLE connection still means restarting the transfer from the beginning.",
    ],
    demo: "ota",
    demoAfter: 2,
  },
  {
    id: "cycle",
    no: "07",
    color: "#5b6837",
    cover: "cycle",
    category: ["研究工具", "Research"],
    period: ["2026", "2026"],
    stack: ["Python", "pandas", "PyMuPDF", "TypeScript", "Cloudflare D1", "LLM"],
    name: ["周期刻度", "Cycle Benchmarks"],
    title: ["股价每天变，研究报告要每天重写吗？", "Updating prices without rewriting the report"],
    summary: [
      "我把财报里的原始数字、模型写的分析和每天的行情分开保存。更新股价时只换数字；年报里找不到的那一项，报告得写清楚缺在哪里。",
      "I keep figures from filings separate from the analysis and daily prices. A new closing price updates the numbers without changing the argument. If a figure is missing, the report has to explain the gap.",
    ],
    facts: [
      [["3 层数据", "3 layers"], "财报数字、分析文字和每日行情分别更新", "Filing data, analysis and prices update independently"],
      [["28 项检查", "28 checks"], "财务信息质量 13 项、治理与股东行为 9 项、经营风险 6 项", "13 on financial reporting, 9 on governance and 6 on operating risks"],
      [["7 个章节", "7 sections"], "报告结构固定，引用哪些证据则取决于公司类型", "Each report follows the same outline but uses evidence suited to the company"],
    ],
    flow: [
      ["取数", "本地财报、年报 PDF、公告和行情分别进入缓存，字段先标准化", "Collect", "Local statements, annual-report PDFs, filings and prices enter caches and are normalized"],
      ["计算", "用代码计算业务占比，核对利润和现金流，生成 28 项检查结果和同业对比", "Calculate", "Compute segment shares, reconcile profit with cash flow, run 28 checks and compare peers."],
      ["组报告", "模型按七节结构写静态分析，行情放进占位符模板，不进正文", "Compose", "A model writes the static seven-section analysis; live market values live in template placeholders"],
      ["校验", "检查报告是否完整、日期是否一致，再按访问权限导出对应的章节", "Validate", "Check dates and completeness, then export only the sections each reader can access."],
    ],
    sections: [
      {
        id: "layers",
        title: ["把每天要换的数字单独存放", "Which numbers change every day?"],
        paragraphs: [
          [
            "昨天写进报告的「市值 108 亿」，今天就可能过时。最早我把行情和财报一起交给模型写，每天重写一遍，花钱不说，连原本不用改的分析也跟着变了。后来我让 Python 先算好财报指标，存下公式和出处。模型写分析时给市值、股价和市净率分位留空，日更脚本再把最新数字填进去，全程不用重新调用模型。",
            "A market cap of 10.8 billion can go stale overnight. I used to give the model prices and filings together. Rewriting the report every day cost money and sometimes changed the analysis even when nothing in the filing had changed. Now Python calculates the financial metrics and records their sources. The model leaves placeholders for market data. A daily script fills them in without calling the model again.",
          ],
          [
            "动态模板也要校验。每个会变的字段都有明确的占位符，比如日期、市值、PB、分位或估值带；正文里的第七问和关键结论，必须和动态层里的日期、市值、PB 对上，否则校验不过。优势与风险清单原则上不写当日行情数字，确实需要时只能注册成模板，不能手写一串看起来像事实的数字。这样日更只做有界替换，不会把论证重新改一遍。",
            "The templates are checked as well. Each volatile field has a known placeholder for date, market cap, PB, percentile or active valuation band. The seventh question and key conclusions must match the as-of date, market cap and PB in the dynamic overlay, or validation fails. Advantages and risks generally do not embed same-day prices; where they must, the text is registered as a template rather than hand-written numbers that merely look current. The daily refresh is a bounded substitution, not another rewrite of the argument.",
          ],
        ],
      },
      {
        id: "evidence",
        title: ["年报里找不到的数，不能填零", "A missing figure isn’t a zero"],
        paragraphs: [
          [
            "事实层从标准化后的财务报表、主营构成、公告和年报 PDF 生成。比如利润到经营现金流的桥接，是从现金流量表补充资料里逐项抽出来的；业务拆分把按产品、按行业和按地区分开，并剔除低毛利贸易对表观毛利率的影响；同业代理曲线只汇总同一赛道可比公司的公开报表，注明样本数和口径。每个数尽量带上报告期、页码或原表名；图片以外的部分只当待核验输入，不会直接变成结论。",
            "The fact layer builds from normalized statements, segment tables, filings and annual-report PDFs. The profit-to-cash bridge, for example, is extracted item by item from cash-flow supplementary schedules. Business splits separate product, industry and geography views and strip low-margin trading from headline margin. Peer proxy curves aggregate public statements from comparable companies with sample count and scope noted. Values carry report period and page or table source where possible; unverified extracts remain inputs, not conclusions.",
          ],
          [
            "28 项排雷清单分成财务信息质量 13 项、治理与股东行为 9 项、经营风险 6 项，每项只有正常、关注、高危、公开数据缺失四种状态。标正常要能说出依据来自年报、季报、资产负债表还是公告；非正常项要写影响说明。最容易出错的是缺失：某条年报附注没抽到，正确结果就是公开数据缺失，不能拿样板公司的页码或默认 0% 当正常。缺失项还必须出现在第七节的数据缺口里，读者看到结论时，得知道哪里没有证据。",
            "The 28-item checklist has 13 financial-quality checks, nine governance checks and six operating-risk checks, each in one of four states: normal, watch, high risk or public data missing. A normal mark needs a named filing basis; anything else needs an impact note. Missing data is the easiest state to get wrong. When an annual-report note was not extracted, the answer is unavailable, not a benchmark company's page number or a default 0% marked normal. Every missing item must also appear in section seven's data-gap list so a reader sees which evidence is absent.",
          ],
        ],
      },
      {
        id: "validator",
        title: ["什么样的报告不能发布？", "What stops a report from going live?"],
        paragraphs: [
          [
            "校验器会把报告 JSON 里的每个字符串走一遍：不能出现买卖建议、评级或目标价；除允许为空的字段外，不能有空白、破折号或 TBD；不能残留内部文件名、缓存术语或没替换的模板；“~”要统一改成连接号，免得 Markdown 吞掉区间；过去发生的事件没写“已完成”，会报时间穿越。公司分型也会影响措辞规则，比如资源约束型不能套用产能过剩出清的句子，牌照事件型要用 PE 加股息率，不能只看 PB。",
            "The validator walks every string in the report JSON. It rejects buy/sell advice, ratings and target prices; blank strings, dashes and TBD outside explicitly nullable fields; leaked cache names, internal file references and unreplaced templates; and tildes that Markdown may swallow as ranges. A dated event in the past without wording that marks it finished fails a time-travel check. Archetype changes phrasing rules too: resource-constrained companies cannot inherit overcapacity-clearing language, and license-event companies must use PE plus dividend yield rather than PB alone.",
          ],
          [
            "报告结构也要逐项核对。七个问题都得有数字支撑，优势和风险的条数要相等，两边各有一个主项，篇幅相差不能超过 15%。估值区间里只能有一档生效，还得与当日行情一致。28 项清单要核对编号、分类和缺失原因。第七节至少列出两处数据缺口，还要写明哪些证据足以推翻判断。只要一项不符，就停止导出。给免费读者的版本在导出时就删掉了受限章节。",
            "Each of the seven questions needs a numerical answer. Strengths and risks must have equal counts, one primary item each and lengths within 15% of each other. Exactly one valuation band must be active and match the daily data. The validator checks all 28 IDs, category counts and explanations for missing entries. Section seven needs at least two data gaps and a test for what would invalidate the conclusion. Any failure stops export. The free edition omits restricted sections entirely.",
          ],
        ],
      },
      {
        id: "premortem",
        title: ["哪些新证据会推翻结论？", "What would change the conclusion?"],
        paragraphs: [
          [
            "我想让几个月后再读这份报告的人知道，哪些变化值得重新查证。于是第七节为每条判断列出可能推翻它的数据或事件，写成机器能检查的规则，并注明需要回头核对的假设。公开站只接收轻量摘要和每日行情。完整结论和模板留在私有同步包里，写入 D1 时附上内容哈希，方便核对发布版本和缓存。",
            "Months later, I want to know which changes should send me back to the filings. Section seven pairs each conclusion with a machine-readable rule describing the evidence that would overturn it and the assumption to revisit. The public site receives a short summary and daily market data. Full conclusions and templates stay in a private bundle with content hashes for D1 deployment and cache checks.",
          ],
          [
            "我能用测试检查样板报告能否通过校验、受限章节有没有被剥离，以及所有公司的事实表能否生成。年报附注缺失时，过去有七处代码会套用写死的值，我也给这些地方补了回归测试。但测试通过并不能说明 PDF 读对了。表格换页、列名改动，或者附注本身含糊，都可能让抽取程序漏掉关键数字。",
            "My tests cover sample reports, removal of restricted sections and generation of fact tables for every company. I also added regression tests for seven places where hard-coded values used to slip in when notes were missing. None of this proves the PDF was read correctly. A page break, a renamed column or an ambiguous footnote can still hide an important figure.",
          ],
        ],
      },
    ],
    limits: [
      "公开资料可能不完整，模型也可能读错。需要据此做判断时，请回到原始公告和财报核对。报告仅供研究参考，不构成投资建议。",
      "Public filings can be incomplete, and the model can misread them. Check the original statements and announcements before relying on a figure. The report is for research, not investment advice.",
    ],
    demo: "facts",
    demoAfter: 2,
    links: [[["周期刻度", "Cycle Benchmarks"], "https://cycle.roam-star.com/"]],
  },
];

export const tools = [
  ["bulkmerge", "BulkMerge", "拼接图片，压缩 GIF 文件", "Stitch images together or shrink a GIF.", "https://bulkmerge.com/", ["图像处理", "Images"]],
  ["stats", "WorkedStats", "输入一组数，逐步算出四分位数", "Work through quartiles step by step.", "https://workedstats.com/", ["统计计算", "Statistics"]],
  ["sqftplan", "SqftPlan", "按房间面积估算装修用料", "Estimate materials for a room.", "https://sqftplan.com/", ["装修估算", "Renovation"]],
  ["pt", "MilPTCalc", "按各项体测成绩计算得分", "Turn fitness test results into scores.", "https://milptcalc.com/", ["体测计分", "Fitness"]],
];

export const earlier = [
  ["电影配音练习", "Film dubbing", "对照双语字幕，一句一句跟着电影练配音。", "Practice dubbing film scenes one line at a time with bilingual subtitles."],
  ["光纤传感监测", "Fiber sensing", "把传感器发来的数据按设备分队列，每小时汇总一次。", "Queue readings by sensor and calculate hourly statistics."],
  ["企业服务申请", "Service desk", "后台同步服务申请，遇到限流或中断后接着处理。", "Sync service requests in the background and resume after interruptions or rate limits."],
];

export const stations = [
  [
    "87.5",
    "NOW",
    "开场白",
    "Welcome",
    "我是 Xeon，欢迎收听。",
    "Hi, I’m Xeon. This is Xeon FM.",
    "我在广州做全栈开发，喜欢折腾。",
    "I’m a full-stack developer in Guangzhou.",
    "这台收音机里藏着五个项目。转动旋钮就能换台，按下播放，听听我用代码写的旋律。",
    "I tucked five projects into this radio. Turn the dial to explore them, or press play to hear the tunes I wrote in code.",
  ],
  [
    "91.6",
    "2021",
    "多轨录音",
    "Multitrack",
    "人声唱完了，伴奏还在响。",
    "The vocals stop. The band plays on.",
    "我想在手机上跟着伴奏录一首歌。",
    "I built a recording studio for my phone.",
    "人声唱完，我就用静音补齐这一轨。伴奏能继续了，可再加一条空轨，整首歌的音量竟然变小了。",
    "I padded the vocal track with silence so the backing track could play on. But adding an empty track made the mix quieter.",
    "audio-studio",
  ],
  [
    "95.7",
    "2025",
    "会议录音",
    "Meetings",
    "字幕停了，录音还在继续。",
    "Captions freeze. Recording goes on.",
    "开会时断网，最怕漏掉一句关键的话。",
    "What if the Wi-Fi drops mid-meeting?",
    "我把麦克风采到的声音分成两路。一路留在手机里，另一路发给转写服务。网络再慢，写文件也不用等字幕。",
    "I send the audio to two places at once. The phone saves a local copy even if the live transcription service goes offline.",
    "meeting-audio",
  ],
  [
    "99.8",
    "2026",
    "桌面记忆",
    "Memory",
    "只记得两个字，也想搜得到。",
    "Two characters should be enough.",
    "那条报销说明，到底是邮件还是聊天记录？",
    "Was that expense policy in an email or a chat?",
    "我把邮件、对话、日程和待办放在一起搜。偏偏「报销」只有两个字，比全文索引能识别的最短词还少一个。",
    "I built one search for both. But 报销, the Chinese word for reimbursement, was one character too short for the index.",
    "desktop-memory",
  ],
  [
    "103.9",
    "2026",
    "跨端编程",
    "Agent console",
    "我出门了，代码还在跑。",
    "Away from my desk, still in the loop.",
    "用手机能看到编程助手的进度吗？",
    "How far has my coding agent got?",
    "项目和进程都留在电脑上。手机记住上次读到的消息编号，重连时从下一条接着看，不必重新跑任务。",
    "The job stays on my computer. My phone remembers the last event it saw and asks for the rest when it reconnects.",
    "agent-console",
  ],
  [
    "108.0",
    "2026",
    "随身设备",
    "Device link",
    "蓝牙连上了，耳机还没响。",
    "Phone connected. Headset silent.",
    "一个「已连接」，说不清到底连上了什么。",
    "What exactly does “connected” mean?",
    "手机已经连上设备，设备却可能还在等 Wi-Fi，耳机也没配对。我给每一步都留了自己的状态。",
    "The device might still be joining Wi-Fi or pairing with a headset. I gave each connection its own status.",
    "device-companion",
  ],
];
