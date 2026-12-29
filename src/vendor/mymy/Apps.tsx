/* React/data adapters for dudwo5/Mymy UI templates: kt/ktn/KHD/bub,
 * igHome/igProfile/igDM/igSheet, xHome. See NOTICE.txt for permission.
 * Author content, DOM globals, timers and media dependencies are excluded. */
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Search,
  Plus,
  Settings,
  Users,
  MessageCircle,
  MoreHorizontal,
  Heart,
  Home,
  Grid,
  Send,
  Bookmark,
  Repeat2,
  BarChart2,
  Share,
  User,
  Bell,
  X,
  Smile,
  Menu,
  Compass,
} from "lucide-react";
import type { SkinProps } from "../../AppSkins";
import { Avatar, Media } from "../../skins/shared";
import { useSkinState } from "../../skinState";
import { makeItem, type Item } from "../../schema";
import "./ui.css";
import "./adapter.css";
function grouped(items: Item[]) {
  return [...new Set(items.map((i) => i.title))].map((title) => ({
    title,
    items: items.filter((i) => i.title === title),
  }));
}
export function messageRun(items: Item[], index: number) {
  const m = items[index],
    previous = items[index - 1],
    next = items[index + 1];
  return {
    first:
      !previous ||
      previous.time.slice(0, 10) !== m.time.slice(0, 10) ||
      previous.outgoing !== m.outgoing ||
      previous.sender !== m.sender,
    last: !next || next.outgoing !== m.outgoing || next.sender !== m.sender,
  };
}
const read = (p: SkinProps, i: Item) =>
  p.creator || i.password ? p.onItem(i) : p.onRead(i.id);
function Blank() {
  return <p className="mymy-empty">暂无内容</p>;
}
function Back({ onClick }: { onClick: () => void }) {
  return (
    <button aria-label="返回" onClick={onClick}>
      <ArrowLeft size={22} />
    </button>
  );
}
export function MymyKakao(p: SkinProps) {
  const [tab, setTab] = useSkinState<string>(p, "mymyTab", "聊天"),
    [sent, setSent] = useSkinState<string[]>(p, "mymyKktSentV4", []),
    [draft, setDraft] = useState(""),
    [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false);
  const [leeFlow, setLeeFlow] = useSkinState<string>(
    p,
    "mymyKktLeeReplyFlowV4",
    "idle",
  );
  const [caseFlow, setCaseFlow] = useSkinState<string>(p, "mymyKktCaseFlowV1", "idle");
  const [juniorFlow, setJuniorFlow] = useSkinState<string>(p, "mymyKktJuniorFlowV1", "idle");
  const [kaiFlow, setKaiFlow] = useSkinState<string>(p, "mymyKktKaiFlowV1", "idle");
  const [juniorConcernFlow, setJuniorConcernFlow] = useSkinState<string>(p, "mymyKktJuniorConcernFlowV1", "idle");
  const [readMessageIds, setReadMessageIds] = useSkinState<string[]>(p, "mymyKktReadMessageIdsV1", []);
  const list = grouped(p.items),
    messages = [
      ...p.items.filter((i) => i.title === p.thread),
      ...sent.flatMap((raw, index) => {
        try {
          const entry: unknown = JSON.parse(raw);
          if (
            !Array.isArray(entry) ||
            (entry.length !== 3 && entry.length !== 5) ||
            !entry.every((v) => typeof v === "string") ||
            entry[0] !== p.thread
          )
            return [];
          return [
            makeItem({
              id: "local-kkt-" + index,
              title: entry[0],
              body: entry[1],
              time: entry[2],
              sender: entry[3] || p.owner || "机主",
              outgoing: entry.length === 5 ? entry[4] === "out" : true,
              meta: { local: "true" },
            }),
          ];
        } catch {
          return [];
        }
      }),
    ],
    scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = scroll.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [p.thread, messages.length]);
  useEffect(() => {
    if (!p.thread) return;
    const unreadIds = p.items.filter((item) => item.title === p.thread && item.meta.unread).map((item) => item.id);
    if (unreadIds.length) {
      setReadMessageIds((previous) => [...new Set([...previous, ...unreadIds])]);
      unreadIds.forEach((id) => p.onRead(id));
    }
  }, [p.thread]);
  useEffect(() => {
    if (
      p.thread === "李灿" &&
      leeFlow === "idle" &&
      messages.some((m) => m.id === "chat-leechan-20260903-0")
    ) {
      const timer = window.setTimeout(() => {
        setDraft("我看了");
        setLeeFlow("reply-1");
      }, 1000);
      return () => window.clearTimeout(timer);
    }
  }, [p.thread, leeFlow, messages.some((m) => m.id === "chat-leechan-20260903-0")]);
  useEffect(() => {
    if (p.thread === "局长" && p.ui?.directorUnlocked === true && caseFlow === "idle") {
      setDraft("收到");
      setCaseFlow("reply-ready");
    }
    if (p.thread === "后辈" && p.ui?.juniorUnlocked === true && juniorFlow === "idle") {
      setDraft("辛苦了。还有，这件事暂时先别跟其他人提起，麻烦你保密。");
      setJuniorFlow("reply-ready");
    }
    if (p.thread === "休宁凯" && p.ui?.kaiUnlocked === true && kaiFlow === "idle") {
      setDraft("我最近在调查一个案件，死的是一个作家，你应该刷到了吧？");
      setKaiFlow("reply-1");
    }
    if (p.thread === "后辈" && p.ui?.juniorConcernUnlocked === true && juniorConcernFlow === "idle") {
      setDraft("不用担心 只是去印证一下我的猜想 不会有什么事的");
      setJuniorConcernFlow("reply-1");
    }
  }, [p.thread, p.ui?.directorUnlocked, p.ui?.juniorUnlocked, p.ui?.kaiUnlocked, p.ui?.juniorConcernUnlocked, caseFlow, juniorFlow, kaiFlow, juniorConcernFlow]);
  return (
    <div className="mymy-ui mymy-kakao" data-mymy="kakao">
      {p.thread ? (
        <>
          <header className="kzth">
            <Back onClick={() => p.onThread("")} />
            <span className="kzname">{p.thread}</span>
            <span className="kzpill">
              <button aria-label="聊天菜单" onClick={() => setMenu(!menu)}>
                <Menu size={21} />
              </button>
            </span>
          </header>
          <div className="msgs kk" ref={scroll}>
            {messages.map((m, i) => {
              const run = messageRun(messages, i);
              return (
                <div
                  key={m.id}
                  className={
                    "kzm " +
                    (m.outgoing ? "kzmy" : "kzot") +
                    (run.first ? " first" : "")
                  }
                >
                  {!m.outgoing && run.first && (
                    <>
                      <div className="kzmav">
                        <Avatar name={m.sender} src={m.avatar} />
                      </div>
                      <div className="kzmn">{m.sender}</div>
                    </>
                  )}
                  {m.outgoing && run.last && (
                    <span className="kzt">
                      {m.meta.unread || ""}
                      <br />
                      {m.time.slice(-5)}
                    </span>
                  )}
                  <button
                    className={"kzbub" + (m.media ? " kzimg" : "")}
                    onClick={() => {
                      if (m.meta.local === "true") return;
                      if (m.meta.appTarget) {
                        p.onOpenApp?.(
                          m.meta.appTarget,
                          m.meta.appTarget === "naver" ? "naver-hot-20260822" : undefined,
                        );
                        return;
                      }
                      if (m.meta.url) {
                        window.open(m.meta.url, "_blank", "noopener,noreferrer");
                        return;
                      }
                      read(p, m);
                    }}
                  >
                    {m.meta.url ? (
                      <span className="kz-link-preview">
                        <strong>{m.meta.source || "NAVER论坛"}</strong>
                        <span>{m.meta.linkTitle || m.body}</span>
                        <small>点击查看帖子 ↗</small>
                      </span>
                    ) : m.media ? <Media item={m} /> : m.body}
                  </button>
                  {!m.outgoing && run.last && (
                    <span className="kzt">{m.time.slice(-5)}</span>
                  )}
                </div>
              );
            })}
            {!messages.length && <Blank />}
          </div>
          <form
            className={"kzinp" + (p.thread === "李灿" && leeFlow.startsWith("reply-") ? " kzinp-suggested" : "") + (p.thread === "李灿" && leeFlow.startsWith("waiting-") ? " kzinp-waiting" : "")}
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) {
                const body = draft.trim();
                if (p.thread === "局长" && caseFlow === "reply-ready") {
                  setSent((prev) => [...prev, JSON.stringify(["局长", body, "2026-09-03 10:03", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setCaseFlow("done");
                  p.onUi?.("caseCalendarUnlocked", true);
                } else if (p.thread === "后辈" && juniorFlow === "reply-ready") {
                  setSent((prev) => [...prev, JSON.stringify(["后辈", body, "2026-09-04 13:04", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setJuniorFlow("done");
                  p.onUi?.("kaiUnlocked", true);
                } else if (p.thread === "后辈" && juniorConcernFlow === "reply-1") {
                  setSent((prev) => [...prev, JSON.stringify(["后辈", body, "2026-09-04 13:17", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setJuniorConcernFlow("waiting-1");
                  window.setTimeout(() => {
                    setSent((prev) => [...prev, JSON.stringify(["后辈", "前辈，您真的认为和那个孩子有关吗？可是局长不是说他一直在被严加看管......", "2026-09-04 13:18", "后辈", "in"])]);
                    setDraft("所以我就更不会有事了 就当去看望一下 你继续跟进调查就行");
                    setJuniorConcernFlow("reply-2");
                  }, 850);
                } else if (p.thread === "后辈" && juniorConcernFlow === "reply-2") {
                  setSent((prev) => [...prev, JSON.stringify(["后辈", body, "2026-09-04 13:19", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setJuniorConcernFlow("waiting-2");
                  window.setTimeout(() => {
                    setSent((prev) => [...prev, JSON.stringify(["后辈", "好的。您注意安全。", "2026-09-04 13:20", "后辈", "in"])]);
                    setJuniorConcernFlow("done");
                    p.onUi?.("memoUnlocked", true);
                  }, 850);
                } else if (p.thread === "休宁凯" && kaiFlow === "reply-1") {
                  setSent((prev) => [...prev, JSON.stringify(["休宁凯", body, "2026-09-04 13:09", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setKaiFlow("waiting-1");
                  window.setTimeout(() => {
                    setSent((prev) => [...prev, JSON.stringify(["休宁凯", "啊......", "2026-09-04 13:09", "休宁凯", "in"])]);
                    window.setTimeout(() => {
                      setSent((prev) => [...prev, JSON.stringify(["休宁凯", "我知道哥你要问什么了。", "2026-09-04 13:09", "休宁凯", "in"])]);
                      window.setTimeout(() => {
                        setSent((prev) => [...prev, JSON.stringify(["休宁凯", "我在那里工作过的事情，哥不会告诉别人吧？好不容易才糊弄过去......", "2026-09-04 13:10", "休宁凯", "in"])]);
                        setDraft("我是那种人吗？你好好配合我现在的调查就行。把你当时那个记录给我一份。");
                        setKaiFlow("reply-2");
                      }, 850);
                    }, 850);
                  }, 850);
                } else if (p.thread === "休宁凯" && kaiFlow === "reply-2") {
                  setSent((prev) => [...prev, JSON.stringify(["休宁凯", body, "2026-09-04 13:11", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setKaiFlow("waiting-2");
                  window.setTimeout(() => {
                    setSent((prev) => [...prev, JSON.stringify(["休宁凯", "唉 我知道了", "2026-09-04 13:11", "休宁凯", "in"])]);
                    p.onUi?.("kaiMailUnlocked", true);
                    window.setTimeout(() => {
                      setSent((prev) => [...prev, JSON.stringify(["休宁凯", "哥一定要保密啊！！！！", "2026-09-04 13:12", "休宁凯", "in"])]);
                      setDraft("知道啦 就这一次哦......");
                      setKaiFlow("reply-3");
                    }, 1100);
                  }, 900);
                } else if (p.thread === "休宁凯" && kaiFlow === "reply-3") {
                  setSent((prev) => [...prev, JSON.stringify(["休宁凯", body, "2026-09-04 13:13", p.owner || "yawnzzn", "out"])]);
                  setDraft("");
                  setKaiFlow("done");
                } else if (p.thread === "李灿" && leeFlow.startsWith("reply-")) {
                  const step = Number(leeFlow.slice(-1));
                  const playerClock = ["09:43", "09:45", "09:48"][step - 1];
                  const leeReplies = [
                    "这和你很久之前给我讲的你办的那个案子不是一模一样吗？",
                    "啊 怪不得 我今天点进去论坛找不到了 一看才发现发现被删除了",
                    "现在已经都没法评论了 你去看看吧",
                  ];
                  const leeClocks = ["09:44", "09:47", "09:51"];
                  const nextDrafts = [
                    "对啊 所以我没来得及回复你就赶快汇报给上面了 那个帖子太火爆了 会造成不好的影响。",
                    "？我们这边没有删除啊？我去看看怎么回事......",
                  ];
                  const playerMessage = JSON.stringify([
                    "李灿",
                    body,
                    "2026-09-03 " + playerClock,
                    p.owner || "yawnzzn",
                    "out",
                  ]);
                  const leeMessage = JSON.stringify([
                    "李灿",
                    leeReplies[step - 1],
                    "2026-09-03 " + leeClocks[step - 1],
                    "李灿",
                    "in",
                  ]);
                  const historyAfterPlayer = [...sent, playerMessage];
                  setSent(historyAfterPlayer);
                  setDraft("");
                  setLeeFlow("waiting-" + step);
                  window.setTimeout(() => {
                    setSent([...historyAfterPlayer, leeMessage]);
                    if (nextDrafts[step - 1]) {
                      setDraft(nextDrafts[step - 1]);
                      setLeeFlow("reply-" + (step + 1));
                    } else {
                      setLeeFlow("done");
                    }
                  }, 1000);
                } else {
                  setSent([
                    ...sent,
                    JSON.stringify([p.thread, body, p.virtualTime || "09:41"]),
                  ]);
                  setDraft("");
                }
              }
            }}
          >
            <button
              type="button"
              aria-label="添加聊天内容"
              onClick={() => (p.creator ? p.onAdd() : setMenu(!menu))}
            >
              <Plus size={21} />
            </button>
            <input
              aria-label="KKT消息"
              placeholder={p.thread === "李灿" && leeFlow.startsWith("reply-") ? "点击发送继续对话" : p.thread === "李灿" && leeFlow.startsWith("waiting-") ? "李灿正在回复…" : "输入消息"}
              value={draft}
              disabled={p.thread === "李灿" && leeFlow.startsWith("waiting-")}
              maxLength={2000}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Smile size={22} />
            <button
              className={draft.trim() ? "go" : ""}
              aria-label="发送KKT消息"
              disabled={!draft.trim() || (p.thread === "李灿" && leeFlow.startsWith("waiting-"))}
            >
              ↑
            </button>
          </form>
          {menu && (
            <div className="mymy-local-menu">
              <strong>{p.thread}</strong>
              <p>
                群成员：{[...new Set(messages.map((m) => m.sender))].join("、")}
              </p>
              <button onClick={() => setMenu(false)}>完成</button>
            </div>
          )}
        </>
      ) : (
        <div className="kzkk">
          <div className="kzhd">
            <header className="kzkh">
              <b className="kzti">
                {tab === "好友" ? p.owner || "好友" : "聊天"}
              </b>
              <span className="kzic">
                <button
                  aria-label="搜索聊天"
                  onClick={() => setQuery(query ? "" : " ")}
                >
                  <Search size={21} />
                </button>
                {p.creator && (
                  <button aria-label="新增内容" onClick={p.onAdd}>
                    <Plus />
                  </button>
                )}
                <button aria-label="KKT设置" onClick={() => setMenu(!menu)}>
                  <Settings size={21} />
                </button>
              </span>
            </header>
            <div className="kzkc2">
              {["好友", "聊天"].map((t) => (
                <button
                  key={t}
                  className={
                    "kzkpl " +
                    (t === tab || (t === "为你推荐" && tab === "推荐")
                      ? "on"
                      : "")
                  }
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {query !== "" && (
              <input
                className="mymy-search"
                aria-label="搜索KKT"
                value={query.trimStart()}
                onChange={(e) => setQuery(e.target.value || " ")}
                placeholder="搜索"
              />
            )}
          </div>
          <div className="kzkb">
            <div className="kzksec">
              {tab === "好友" ? "好友" : "全部聊天"} {list.length}
            </div>
            {list
              .filter((g) => g.title.includes(query.trim()))
              .map((g) => {
                const last = g.items.at(-1)!;
                return (
                  <button
                    className="kzkr kzkcr"
                    key={g.title}
                    onClick={() => {
                      const unreadIds = g.items.filter((item) => item.meta.unread).map((item) => item.id);
                      if (unreadIds.length) {
                        setReadMessageIds((previous) => [...new Set([...previous, ...unreadIds])]);
                        unreadIds.forEach((id) => p.onRead(id));
                      }
                      p.onThread(g.title);
                    }}
                  >
                    <Avatar name={last.sender || g.title} src={last.avatar} />
                    <span className="kzkn">
                      <b>{g.title}</b>
                      <small>{tab === "好友" ? last.sender : last.body}</small>
                    </span>
                    <span className="kzkmt">
                      {last.time.slice(-5)}
                      {last.meta.unread &&
                        !readMessageIds.includes(last.id) &&
                        !(g.title === "李灿" && leeFlow !== "idle") && (
                          <i className="kzkbd">{last.meta.unread}</i>
                        )}
                    </span>
                  </button>
                );
              })}
            {!list.length && <Blank />}
          </div>
          <nav className="kzknv">
            {[Users, MessageCircle, Compass, Grid, MoreHorizontal].map(
              (Icon, i) => (
                <button
                  key={i}
                  aria-label={["好友", "聊天", "发现", "更多功能", "设置"][i]}
                  className={(tab === "好友" ? 0 : 1) === i ? "on" : ""}
                  onClick={() =>
                    i < 2 ? setTab(["好友", "聊天"][i]) : setMenu(true)
                  }
                >
                  <Icon />
                </button>
              ),
            )}
          </nav>
          {menu && (
            <div className="mymy-local-menu">
              <strong>KakaoTalk</strong>
              <p>作品内聊天</p>
              <button onClick={() => setMenu(false)}>完成</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export function MymyInstagram(p: SkinProps) {
  const [tab, setTab] = useSkinState<string>(p, "mymyTab", "主页"),
    [liked, setLiked] = useSkinState<string[]>(p, "mymyLiked", []),
    [saved, setSaved] = useSkinState<string[]>(p, "mymySaved", []),
    [replies, setReplies] = useSkinState<string[]>(p, "mymyReplies", []),
    [seen, setSeen] = useSkinState<string[]>(p, "mymySeen", []);
  const [sheet, setSheet] = useState<Item | null>(null),
    [selected, setSelected] = useState<Item | null>(null),
    [story, setStory] = useState(0),
    [draft, setDraft] = useState(""),
    [pop, setPop] = useState("");
  const posts = p.items.filter(
      (i) => i.folder !== "私信" && i.meta.story !== "true",
    ),
    stories = p.items.filter((i) => i.meta.story === "true"),
    dms = p.items.filter((i) => i.folder === "私信"),
    active = stories[story - 1];
  const toggle = (id: string, values: string[], set: (v: string[]) => void) =>
    set(values.includes(id) ? values.filter((v) => v !== id) : [...values, id]);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(
      () => setStory((n) => (n < stories.length ? n + 1 : 0)),
      5000,
    );
    return () => clearTimeout(t);
  }, [active, stories.length]);
  const openStory = (i: number) => {
    const m = stories[i];
    setSeen([...new Set([...seen, m.id])]);
    read(p, m);
    setStory(i + 1);
  };
  const openPost = (i: Item) => {
    if (p.creator || i.password) p.onItem(i);
    else {
      read(p, i);
      setSelected(i);
    }
  };
  const post = (i: Item) => (
    <article className="igp" key={i.id}>
      <header className="igph">
        <Avatar name={i.sender} src={i.avatar} />
        <div className="igpn">
          <button onClick={() => setTab("个人主页")}>
            <b>{i.sender}</b>
          </button>
          <small>{i.meta.location || i.time}</small>
        </div>
        <button aria-label="帖子详情" onClick={() => openPost(i)}>
          <MoreHorizontal />
        </button>
      </header>
      <div
        className="carw"
        onDoubleClick={() => {
          if (!liked.includes(i.id)) setLiked([...liked, i.id]);
          setPop(i.id);
        }}
      >
        <Media item={i} />
        {pop === i.id && (
          <Heart
            className="mymy-heart-pop"
            fill="white"
            onAnimationEnd={() => setPop("")}
          />
        )}
      </div>
      <div className="iga">
        <button
          aria-label={"点赞" + i.title}
          aria-pressed={liked.includes(i.id)}
          onClick={() => toggle(i.id, liked, setLiked)}
        >
          <Heart
            fill={liked.includes(i.id) ? "#ff3040" : "none"}
            color={liked.includes(i.id) ? "#ff3040" : "currentColor"}
          />
        </button>
        <button
          aria-label={"评论" + i.title}
          onClick={() => {
            read(p, i);
            setSheet(i);
          }}
        >
          <MessageCircle />
        </button>
        <button aria-label="分享帖子" onClick={() => setTab("私信")}>
          <Send />
        </button>
        <button
          className="mymy-save"
          aria-label={"收藏" + i.title}
          aria-pressed={saved.includes(i.id)}
          onClick={() => toggle(i.id, saved, setSaved)}
        >
          <Bookmark fill={saved.includes(i.id) ? "currentColor" : "none"} />
        </button>
      </div>
      <p className="lk2">{i.likes + (liked.includes(i.id) ? 1 : 0)} 次赞</p>
      <button
        className="igc"
        onClick={() => {
          openPost(i);
        }}
      >
        <b>{i.sender}</b> {i.body}
      </button>
      <button className="cmall" onClick={() => setSheet(i)}>
        查看评论{" "}
        {i.comments.length +
          replies.filter((r) => r.startsWith(i.id + "\t")).length}
      </button>
      <p className="igt">{i.time}</p>
    </article>
  );
  return (
    <div className="mymy-ui mymy-instagram" data-mymy="instagram">
      <div className="ig">
        <header className="igh">
          <button
            aria-label={selected ? "返回Instagram动态" : "关闭当前App"}
            onClick={() => (selected ? setSelected(null) : p.onBack())}
          >
            <ArrowLeft />
          </button>
          <span className="igl2">
            {selected ? "帖子" : tab === "主页" ? "Instagram" : tab}
          </span>
          <button aria-label="打开私信" onClick={() => setTab("私信")}>
            <Send />
          </button>
        </header>
        <div className="igb">
          {selected && post(selected)}
          {!selected && tab === "主页" && (
            <>
              <div className="sts">
                {stories.map((s, n) => (
                  <button
                    className="st"
                    key={s.id}
                    onClick={() => openStory(n)}
                  >
                    <span
                      className={"sr on " + (seen.includes(s.id) ? "seen" : "")}
                    >
                      <Avatar name={s.sender} src={s.avatar} />
                    </span>
                    <small>{s.sender}</small>
                  </button>
                ))}
              </div>
              {posts.map(post)}
              {!posts.length && <Blank />}
            </>
          )}
          {!selected && tab === "个人主页" && (
            <>
              <div className="pf">
                <Avatar name={p.owner || "机主"} />
                <div className="ps">
                  <div>
                    <b>{posts.length}</b>
                    <small>帖子</small>
                  </div>
                  <div>
                    <b>—</b>
                    <small>粉丝</small>
                  </div>
                  <div>
                    <b>—</b>
                    <small>关注</small>
                  </div>
                </div>
              </div>
              <p className="pn">{p.owner}</p>
              <div className="ptab">
                <div className="on">
                  <Grid />
                </div>
              </div>
              <div className="pg2">
                {posts.map((i) => (
                  <button key={i.id} onClick={() => openPost(i)}>
                    <Media item={i} />
                  </button>
                ))}
              </div>
            </>
          )}
          {!selected && tab === "私信" && (
            <>
              {dms.map((i) => (
                <button className="kzkr" key={i.id} onClick={() => openPost(i)}>
                  <Avatar name={i.sender} src={i.avatar} />
                  <span className="kzkn">
                    <b>{i.title}</b>
                    <small>{i.body}</small>
                  </span>
                </button>
              ))}
              {!dms.length && <Blank />}
            </>
          )}
          {!selected && tab === "搜索" && (
            <>
              <input
                className="mymy-search"
                aria-label="搜索Instagram"
                placeholder="搜索"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              {posts
                .filter((i) => (i.title + i.body + i.sender).includes(draft))
                .map(post)}
            </>
          )}
        </div>
        <nav className="mymy-ig-nav">
          {[Home, Search, Send, User].map((Icon, n) => (
            <button
              key={n}
              aria-label={["主页", "搜索", "私信", "个人主页"][n]}
              aria-pressed={
                !selected && tab === ["主页", "搜索", "私信", "个人主页"][n]
              }
              onClick={() => {
                setSelected(null);
                setTab(["主页", "搜索", "私信", "个人主页"][n]);
              }}
            >
              <Icon />
            </button>
          ))}
        </nav>
      </div>
      {sheet && (
        <div className="kzcs">
          <button
            className="kzbk"
            aria-label="关闭评论"
            onClick={() => setSheet(null)}
          />
          <section className="kzsh" role="dialog" aria-label="Instagram评论">
            <div className="mymy-sheet-handle" />
            <header>
              <b>评论</b>
              <button aria-label="关闭评论面板" onClick={() => setSheet(null)}>
                <X />
              </button>
            </header>
            <div className="mymy-comments">
              {[
                ...sheet.comments,
                ...replies
                  .filter((r) => r.startsWith(sheet.id + "\t"))
                  .map((r) => r.split("\t").slice(1).join("\t")),
              ].map((c, n) => (
                <p key={n}>
                  <Avatar name={c.split(":")[0]} />
                  {c}
                </p>
              ))}
            </div>
            <form
              className="cmb2"
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) {
                  setReplies([...replies, sheet.id + "\t" + draft.trim()]);
                  setDraft("");
                }
              }}
            >
              <input
                aria-label="添加评论"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="添加评论"
                maxLength={500}
              />
              <button>发布</button>
            </form>
          </section>
        </div>
      )}
      {active && (
        <div
          className="mymy-story"
          onPointerDown={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const next =
              e.clientX - box.left < box.width * 0.3 ? story - 1 : story + 1;
            setStory(next > stories.length ? 0 : Math.max(0, next));
          }}
        >
          <div className="mymy-story-bars">
            {stories.map((s, n) => (
              <i key={s.id} className={n < story ? "seen" : ""} />
            ))}
          </div>
          <header>
            <Avatar name={active.sender} src={active.avatar} />
            <b>{active.sender}</b>
            <button
              aria-label="关闭快拍"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setStory(0)}
            >
              <X />
            </button>
          </header>
          <Media item={active} />
          <p>{active.body}</p>
        </div>
      )}
    </div>
  );
}
export function MymyX(p: SkinProps) {
  const [dark, setDark] = useSkinState<boolean>(p, "x-dark", true);
  const [tab, setTab] = useSkinState<string>(p, "mymyTab", "推荐"),
    [likes, setLikes] = useSkinState<string[]>(p, "mymyXLikes", []),
    [reposts, setReposts] = useSkinState<string[]>(p, "mymyXReposts", []),
    [marks, setMarks] = useSkinState<string[]>(p, "mymyXMarks", []),
    [query, setQuery] = useState("");
  const isLiked = (id: string) =>
    typeof p.ui?.["liked-" + id] === "boolean"
      ? Boolean(p.ui["liked-" + id])
      : likes.includes(id);
  const isSaved = (id: string) =>
    typeof p.ui?.["saved-" + id] === "boolean"
      ? Boolean(p.ui["saved-" + id])
      : marks.includes(id);
  const toggle = (id: string, v: string[], set: (x: string[]) => void) =>
    set(v.includes(id) ? v.filter((x) => x !== id) : [...v, id]);
  return (
    <div
      className={"mymy-ui mymy-x " + (dark ? "x-reference-dark" : "")}
      data-mymy="twitter"
    >
      <div className="kzxw">
        <header className="kzxh">
          <button aria-label="关闭当前App" onClick={p.onBack}>
            <ArrowLeft />
          </button>
          <div className="kzxlg">𝕏</div>
          <button aria-label="切换X外观" onClick={() => setDark(!dark)}>
            <User />
          </button>
        </header>
        <div className="kzxtb">
          {["为你推荐", "正在关注", "添加 +", "时间"].map((t) => (
            <button
              className={t === tab ? "on" : ""}
              key={t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "搜索" && (
          <input
            className="mymy-search"
            aria-label="搜索X"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索"
          />
        )}
        <div className="kzxfd">
          {p.items
            .filter((i) => (i.title + i.body).includes(query))
            .map((i) => (
              <article className="kzxt" key={i.id}>
                <Avatar name={i.sender} src={i.avatar} />
                <div className="kzxb">
                  <div className="kzxn">
                    <b>{i.sender}</b>
                    <small>
                      @{i.meta.handle || "user"} · {i.time.slice(-5)}
                    </small>
                    <em>
                      <MoreHorizontal size={18} />
                    </em>
                  </div>
                  <button
                    className="kzxx"
                    onClick={() => {
                      read(p, i);
                      p.onItem(i);
                    }}
                  >
                    {i.body}
                  </button>
                  {i.media && (
                    <button
                      className="kzxv"
                      aria-label="打开媒体"
                      onClick={() => p.onItem(i)}
                    >
                      <Media item={i} />
                    </button>
                  )}
                  <div className="kzxac">
                    <button
                      aria-label={"评论" + i.title}
                      onClick={() => p.onItem(i)}
                    >
                      <MessageCircle />
                      {i.comments.length}
                    </button>
                    <button
                      aria-label={"转发" + i.title}
                      aria-pressed={reposts.includes(i.id)}
                      onClick={() => toggle(i.id, reposts, setReposts)}
                    >
                      <Repeat2 />
                      {reposts.includes(i.id) ? 1 : 0}
                    </button>
                    <button
                      aria-label={"点赞" + i.title}
                      aria-pressed={isLiked(i.id)}
                      onClick={() => {
                        toggle(i.id, likes, setLikes);
                        p.onUi?.("liked-" + i.id, !isLiked(i.id));
                      }}
                    >
                      <Heart fill={isLiked(i.id) ? "#f91880" : "none"} />
                      {i.likes + (isLiked(i.id) ? 1 : 0)}
                    </button>
                    <span>
                      <BarChart2 />
                      {i.meta.views || "—"}
                    </span>
                    <button
                      aria-label={"收藏" + i.title}
                      aria-pressed={isSaved(i.id)}
                      onClick={() => {
                        toggle(i.id, marks, setMarks);
                        p.onUi?.("saved-" + i.id, !isSaved(i.id));
                      }}
                    >
                      <Bookmark />
                    </button>
                    <button aria-label="分享" onClick={() => p.onItem(i)}>
                      <Share />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          {!p.items.length && <Blank />}
        </div>
        <nav className="kzxnav">
          {[Home, Search, Bell, MessageCircle].map((Icon, n) => (
            <button
              key={n}
              aria-label={["时间线", "搜索", "通知", "私信"][n]}
              onClick={() => n < 2 && setTab(n ? "搜索" : "推荐")}
              disabled={n > 1}
            >
              <Icon />
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
