import { QQThread } from "./QQThread";
import { NativeComposer } from "../DeviceSystem";
import {
  CheckCheck,
  Compass,
  Hash,
  MessageCircle,
  Mic,
  Phone,
  Plus,
  Send,
  Smile,
  Users,
} from "lucide-react";
import { useState } from "react";
import type { Item } from "../schema";
import {
  Add,
  Avatar,
  Empty,
  groupItems,
  Header,
  Media,
  meta,
  SearchBox,
  Tabs,
  useContent,
  type Props,
} from "./shared";
function Bubbles({
  p,
  items,
  className = "",
}: {
  p: Props;
  items: Item[];
  className?: string;
}) {
  return (
    <div className={`catalog-bubbles ${className}`}>
      <time className="bubble-date">{items[0]?.time.slice(0, 10)}</time>
      {items.map((i) => (
        <div
          className={`catalog-message ${i.outgoing ? "outgoing" : ""}`}
          key={i.id}
        >
          <button onClick={() => (p.creator ? p.onItem(i) : p.onRead(i.id))}>
            {["image", "video", "audio"].includes(i.kind) ? (
              <Media item={i} />
            ) : (
              i.body
            )}
            <small>
              {i.time.slice(-5)}
              {i.read && <CheckCheck size={10} />}
            </small>
          </button>
        </div>
      ))}
    </div>
  );
}
function Composer({ p }: { p: Props }) {
  return (
    <div className="catalog-composer">
      <Plus size={19} />
      <NativeComposer creator={p.creator} onAdd={p.onAdd} />

      <Smile size={20} />
      <Mic size={18} />
    </div>
  );
}
function ChatRows({
  p,
  items,
  round = true,
}: {
  p: Props;
  items: Item[];
  round?: boolean;
}) {
  const names = [...new Set(items.map((i) => i.title))];
  return (
    <>
      {names.map((name) => {
        const last = items.filter((i) => i.title === name).at(-1)!;
        return (
          <button
            className="catalog-chat"
            key={name}
            onClick={() => {
              p.onThread(name);
              p.onRead(name);
            }}
          >
            <Avatar name={name} src={last.avatar} round={round} />
            <span>
              <strong>{name}</strong>
              <p>{last.body}</p>
            </span>
            <time>{last.time.slice(-5)}</time>
          </button>
        );
      })}
      <Empty items={items} />
    </>
  );
}
export function MessagesSkin(p: Props) {
  const { q, setQ, items } = useContent(p, "信息");
  const [unread, setUnread] = useState(false);
  return (
    <div className="catalog-skin native-messages">
      <Header
        p={{ ...p, onBack: () => (p.thread ? p.onThread("") : p.onBack()) }}
      />
      <div className="message-heading">
        <h1>{p.thread || "信息"}</h1>
        {!p.thread && (
          <button onClick={() => setUnread(!unread)}>
            {unread ? "全部" : "未读"}
          </button>
        )}
      </div>
      {p.thread ? (
        <>
          <Bubbles
            p={p}
            items={items.filter((i) => i.title === p.thread)}
            className="sms-bubbles"
          />
          <Composer p={p} />
        </>
      ) : (
        <div className="catalog-scroll">
          <SearchBox value={q} set={setQ} />
          <ChatRows
            p={p}
            items={unread ? items.filter((i) => !i.read) : items}
          />
        </div>
      )}
    </div>
  );
}
export function QQSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "消息");
  const list = items.filter((i) => i.folder !== "空间" && i.kind !== "post");
  return (
    <div className="catalog-skin qq-ui">
      {!p.thread && <Header p={p} />}
      {!p.thread && (
        <div className="qq-profile-bar">
          <Avatar name={p.owner ?? "我"} />
          <div>
            <strong>{p.thread || p.owner || "我的QQ"}</strong>
            <small>QQ</small>
          </div>
        </div>
      )}
      {p.thread ? (
        <QQThread {...p} />
      ) : (
        <>
          <div className="catalog-scroll">
            <SearchBox value={q} set={setQ} />
            {tab === "消息" ? (
              <ChatRows p={p} items={list} />
            ) : tab === "联系人" ? (
              <>
                {[...new Set(list.map((i) => i.sender))].map((s) => (
                  <button
                    key={s}
                    className="qq-contact"
                    onClick={() => {
                      const i = list.find((i) => i.sender === s);
                      if (i) p.onThread(i.title);
                    }}
                  >
                    <Avatar name={s} />
                    {s}
                  </button>
                ))}
              </>
            ) : (
              <div className="qq-space">
                <h2>好友动态</h2>
                {items
                  .filter((i) => i.folder === "空间" || i.kind === "post")
                  .map((i) => (
                    <button key={i.id} onClick={() => p.onItem(i)}>
                      <Avatar name={i.sender} src={i.avatar} />
                      <strong>{i.sender}</strong>
                      <p>{i.body}</p>
                      {i.media && <Media item={i} />}
                      <small>{i.time}</small>
                    </button>
                  ))}
                <Add p={p} label="添加空间动态" />
              </div>
            )}
          </div>
          <Tabs
            tabs={["消息", "联系人", "空间"]}
            value={tab}
            set={setTab}
            icons={[<MessageCircle />, <Users />, <Compass />]}
          />
        </>
      )}
    </div>
  );
}
export function TelegramSkin(p: Props) {
  const { q, setQ, items } = useContent(p, "全部");
  const [folder, setFolder] = useState("全部");
  const folders = ["全部", ...groupItems(items).filter((f) => f !== "未分类")];
  const list =
    folder === "全部" ? items : items.filter((i) => i.folder === folder);
  return (
    <div className="catalog-skin telegram-ui">
      <Header
        p={{ ...p, onBack: () => (p.thread ? p.onThread("") : p.onBack()) }}
      />
      {p.thread ? (
        <>
          <div className="telegram-peer">
            <Avatar name={p.thread} />
            <strong>{p.thread}</strong>
            <span>
              {list.filter((i) => i.title === p.thread).length} 条消息
            </span>
          </div>
          <Bubbles
            p={p}
            items={items.filter((i) => i.title === p.thread)}
            className="telegram-bubbles"
          />
          <Composer p={p} />
        </>
      ) : (
        <>
          <div className="telegram-search">
            <SearchBox value={q} set={setQ} />
          </div>
          <div className="telegram-folders">
            {folders.map((f) => (
              <button
                className={folder === f ? "selected" : ""}
                key={f}
                onClick={() => setFolder(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="catalog-scroll">
            <ChatRows p={p} items={list} />
          </div>
          <div className="telegram-footer">
            <Send size={17} />
            聊天 · {list.length} 条记录
          </div>
        </>
      )}
    </div>
  );
}
export function DiscordSkin(p: Props) {
  const { tab, setTab, items } = useContent(p, "频道");
  const servers = [
    ...new Set(items.map((i) => meta(i, "server", "故事服务器"))),
  ];
  const [server, setServer] = useState(""),
    [channel, setChannel] = useState("");
  const current = server || servers[0] || "服务器";
  const list = items.filter((i) => meta(i, "server", "故事服务器") === current);
  const channels = groupItems(list, "general");
  const active = channel || channels[0] || "general";
  const messages = list.filter((i) => (i.folder || "general") === active);
  return (
    <div className="catalog-skin discord-ui">
      <Header p={p} />
      <div className="discord-layout">
        <aside className="discord-servers">
          {servers.map((s) => (
            <button
              aria-label={`服务器${s}`}
              className={s === current ? "selected" : ""}
              key={s}
              onClick={() => {
                setServer(s);
                setChannel("");
                p.onRead(s);
              }}
            >
              {s.slice(0, 2)}
            </button>
          ))}
        </aside>
        <section className="discord-main">
          <div className="discord-server-name">
            <strong>{current}</strong>
            <Hash size={17} />
          </div>
          <div className="discord-channel-tabs">
            {channels.map((c) => (
              <button
                className={c === active ? "selected" : ""}
                key={c}
                onClick={() => {
                  setChannel(c);
                  p.onRead(c);
                }}
              >
                # {c}
              </button>
            ))}
          </div>
          <div className="discord-current">
            {tab === "频道" ? (
              <>
                <Hash size={16} />
                {active}
              </>
            ) : (
              <>
                <Users size={16} />
                成员
              </>
            )}
          </div>
          <div className="catalog-scroll">
            {tab === "成员"
              ? [...new Set(list.map((i) => i.sender))].map((s) => (
                  <div key={s} className="discord-member">
                    <Avatar name={s} />
                    <span>
                      {s}
                      <small>
                        {meta(
                          list.find((i) => i.sender === s)!,
                          "status",
                          "虚构成员",
                        )}
                      </small>
                    </span>
                  </div>
                ))
              : messages.map((i) => (
                  <button
                    key={i.id}
                    className="discord-message"
                    onClick={() => p.onItem(i)}
                  >
                    <Avatar name={i.sender} />
                    <div>
                      <strong>{i.sender}</strong>
                      <time>{i.time.slice(-5)}</time>
                      <p>{i.body}</p>
                      {i.media && <Media item={i} />}
                    </div>
                  </button>
                ))}
            <Empty items={list} />
          </div>
          <Add p={p} label={`添加 #${active} 的消息`} />
        </section>
      </div>
      <Tabs
        tabs={["频道", "成员"]}
        value={tab}
        set={setTab}
        icons={[<Hash />, <Users />]}
      />
    </div>
  );
}
export function LineSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "聊天");
  return (
    <div className="catalog-skin line-ui">
      <Header
        p={{ ...p, onBack: () => (p.thread ? p.onThread("") : p.onBack()) }}
      />
      {p.thread ? (
        <>
          <h3 className="line-peer">{p.thread}</h3>
          <Bubbles
            p={p}
            items={items.filter((i) => i.title === p.thread)}
            className="line-bubbles"
          />
          <Composer p={p} />
        </>
      ) : (
        <>
          <div className="catalog-scroll">
            <h1>{tab}</h1>
            <SearchBox value={q} set={setQ} />
            {tab === "聊天" ? (
              <ChatRows p={p} items={items} />
            ) : (
              <>
                <div className="line-owner">
                  <Avatar name={p.owner ?? "我"} />
                  <h2>{p.owner ?? "我"}</h2>
                </div>
                <h4>好友</h4>
                <div className="line-friends">
                  {[...new Set(items.map((i) => i.sender))].map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        const i = items.find((i) => i.sender === s);
                        if (i) p.onThread(i.title);
                      }}
                    >
                      <Avatar name={s} />
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <Tabs
            tabs={["好友", "聊天"]}
            value={tab}
            set={setTab}
            icons={[<Users />, <MessageCircle />]}
          />
        </>
      )}
    </div>
  );
}
export function MessengerSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "聊天");
  return (
    <div className="catalog-skin messenger-ui">
      <Header
        p={{ ...p, onBack: () => (p.thread ? p.onThread("") : p.onBack()) }}
      />
      {p.thread ? (
        <>
          <div className="messenger-peer">
            <Avatar name={p.thread} />
            <strong>{p.thread}</strong>
            <Phone size={18} />
          </div>
          <Bubbles
            p={p}
            items={items.filter((i) => i.title === p.thread)}
            className="messenger-bubbles"
          />
          <Composer p={p} />
        </>
      ) : (
        <>
          <div className="catalog-scroll">
            <h1>{tab}</h1>
            <SearchBox value={q} set={setQ} />
            <div className="messenger-people">
              {[...new Set(items.map((i) => i.sender))].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    const i = items.find((i) => i.sender === s);
                    if (i) p.onThread(i.title);
                  }}
                >
                  <Avatar name={s} />
                  <small>{s}</small>
                </button>
              ))}
            </div>
            {tab === "聊天" ? (
              <ChatRows p={p} items={items} />
            ) : (
              <div className="messenger-contacts">
                {items.map((i) => (
                  <button key={i.id} onClick={() => p.onItem(i)}>
                    <Avatar name={i.sender} />
                    <strong>{i.sender}</strong>
                    <small>{i.title}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Tabs
            tabs={["聊天", "联系人"]}
            value={tab}
            set={setTab}
            icons={[<MessageCircle />, <Users />]}
          />
        </>
      )}
    </div>
  );
}


export function ChatGPTSkin(p: Props) {
  const { q, setQ, items } = useContent(p, "对话");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const conversations = [...new Set(items.map((i) => i.title))];
  const current = p.thread;
  const messages = items.filter((i) => i.title === current);
  const latest = (name: string) => items.filter((i) => i.title === name).at(-1);
  return (
    <div className="catalog-skin chatgpt-native">
      <header className="chatgpt-topbar">
        <button aria-label="打开聊天记录" onClick={() => setHistoryOpen(!historyOpen)}>
          <span className="chatgpt-menu-glyph"><i /><i /></span>
        </button>
        <button className="chatgpt-model" onClick={() => setHistoryOpen(false)}>
          ChatGPT <ChevronDown size={13} />
        </button>
        <button aria-label="新建对话" onClick={() => { p.onThread(""); setHistoryOpen(false); }}>
          <SquarePen size={19} />
        </button>
      </header>
      {historyOpen ? (
        <div className="chatgpt-history">
          <div className="chatgpt-history-tools">
            <label><Search size={15} /><input aria-label="搜索对话" placeholder="搜索" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <button aria-label="关闭聊天记录" onClick={() => setHistoryOpen(false)}>完成</button>
          </div>
          <div className="chatgpt-history-label">最近</div>
          {conversations.filter((name) => name.toLowerCase().includes(q.toLowerCase())).map((name) => {
            const last = latest(name);
            if (!last) return null;
            return (
              <button className="chatgpt-history-row" key={name} onClick={() => { p.onThread(name); setHistoryOpen(false); }}>
                <MessageCircle size={17} />
                <span><strong>{name}</strong><small>{last.body}</small></span>
              </button>
            );
          })}
          {!conversations.length && <Empty items={items} />}
          <div className="chatgpt-history-footer">ChatGPT · 对话记录</div>
        </div>
      ) : current ? (
        <>
          <div className="catalog-scroll chatgpt-thread">
            <div className="chatgpt-model-note">ChatGPT</div>
            {messages.map((i) => (
              <article key={i.id} className={i.outgoing ? "chatgpt-turn chatgpt-user-turn" : "chatgpt-turn chatgpt-assistant-turn"}>
                {i.outgoing ? (
                  <div className="chatgpt-user-bubble">{i.body}</div>
                ) : (
                  <>
                    <div className="chatgpt-assistant-mark"><Sparkles size={15} /></div>
                    <div className="chatgpt-answer">
                      <p>{i.body}</p>
                      <div className="chatgpt-answer-actions" aria-label="回答操作">
                        <span title="复制"><Copy size={13} /></span>
                        <span title="赞"><ThumbsUp size={13} /></span>
                        <span title="踩"><ThumbsDown size={13} /></span>
                      </div>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
          <div className="chatgpt-composer-wrap">
            <div className="chatgpt-composer">
              <button aria-label="添加附件"><Plus size={19} /></button>
              <NativeComposer creator={p.creator} onAdd={p.onAdd} />
              <button className="chatgpt-voice" aria-label="语音输入"><AudioLines size={19} /></button>
            </div>
            <small>ChatGPT 也可能会犯错。请核查重要信息。</small>
          </div>
        </>
      ) : (
        <div className="chatgpt-home">
          <div className="chatgpt-greeting">
            <div className="chatgpt-greeting-mark"><Sparkles size={25} /></div>
            <h1>有什么可以帮忙的？</h1>
          </div>
          <div className="chatgpt-home-spacer" />
          <div className="chatgpt-composer-wrap">
            <div className="chatgpt-composer">
              <button aria-label="添加附件"><Plus size={19} /></button>
              <NativeComposer creator={p.creator} onAdd={p.onAdd} />
              <button className="chatgpt-voice" aria-label="语音输入"><AudioLines size={19} /></button>
            </div>
            <small>ChatGPT 也可能会犯错。请核查重要信息。</small>
          </div>
          <div className="chatgpt-recent">
            <div>最近的对话</div>
            {conversations.map((name) => {
              const last = latest(name);
              if (!last) return null;
              return (
                <button className="chatgpt-recent-row" key={name} onClick={() => p.onThread(name)}>
                  <span><strong>{name}</strong><small>{last.body}</small></span>
                  <span>›</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
