import { StatusGlyph } from "./ios/StatusGlyph";
import { SocialDetail, socialDetailApps } from "./skins/SocialDetails";
import { NativeCalculator } from "./ios/Calculator";
import { HomeLauncher } from "./launcher/HomeLauncher";
import { useDeviceLayout } from "./launcher/layout";
import "./launcher/launcher.css";
import { NativeDetail, nativeDetailApps } from "./ios/Details";
import "./ios/details.css";
import {
  SystemNotifications,
  notificationContent,
} from "./SystemNotifications";
import {
  readLauncherOrigin,
  AppWindow,
  screenOrigin,
} from "./vendor/ios-web/Launcher";
import {
  DeviceLock,
  ControlCenter,
  DeviceKeyboard,
  KeyboardContext,
  NativeSettings,
} from "./DeviceSystem";
import { AppArtwork, hasNativeArtwork } from "./AppArtwork";
import { getFields } from "./fields";
import { catalogSkins } from "./skins/catalog";
import "./skins/skins.css";
import "./ios18.css";
import "./device-system.css";
import "./ios/tokens.css";
import "./ios/reference.css";
import "./ios/status-bar.css";
import { WeChatSkin, WhatsAppSkin } from "./AppSkins";
import { RichText } from "./RichText";
import {
  useEffect,
  useState,
  useRef,
  Suspense,
  type CSSProperties,
} from "react";
import { AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  Plus,
  Search,
  LockKeyhole,
  Heart,
  MessageCircle,
  MoreHorizontal,
  ArrowUp,
  Folder,
  Phone as PhoneIcon,
  Star,
  Share2,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { getApp, type AppPlugin } from "./registry";
import {
  initialRuntime,
  safeMedia,
  type Work,
  type Item,
  type Runtime,
  type UiValue,
} from "./schema";
import { dispatch, choose, visible, advance } from "./engine";
import { db } from "./persistence";
export function AppIcon({
  id,
  name,
  small = false,
  custom = "",
  date,
  time,
}: {
  id: string;
  name?: string;
  small?: boolean;
  custom?: string;
  date?: string;
  time?: string;
}) {
  const a = getApp(id);
  const Icon = a.icon;
  return (
    <span className={`app-icon-wrap ${small ? "small" : ""}`}>
      <span className="app-icon" style={{ background: a.color }}>
        {custom ? (
          safeMedia(custom) ? (
            <img src={safeMedia(custom)} alt="自定义图标" />
          ) : (
            <span>{custom.slice(0, 2)}</span>
          )
        ) : hasNativeArtwork(id) ? (
          <AppArtwork id={id} date={date} time={time} />
        ) : (
          <Icon size={small ? 21 : 28} strokeWidth={1.65} />
        )}
      </span>
      {name && <span className="app-name">{name}</span>}
    </span>
  );
}
type PhoneProps = Omit<Parameters<typeof PhoneRuntime>[0], "deviceLayout">;
export function Phone(props: PhoneProps) {
  const deviceLayout = useDeviceLayout(props.work, props.creator);
  return (
    <PhoneRuntime
      {...props}
      work={deviceLayout.work}
      deviceLayout={deviceLayout}
    />
  );
}
function PhoneRuntime({
  deviceLayout,
  work,
  creator = false,
  onEdit,
  onAdd,
  onSettings,
  onOpen,
  runtime: external,
  onRuntime,
}: {
  deviceLayout: ReturnType<typeof useDeviceLayout>;
  work: Work;
  creator?: boolean;
  onEdit?: (app: string, item: Item) => void;
  onAdd?: (app: string) => void;
  onSettings?: () => void;
  onOpen?: (app: string) => void;
  runtime?: Runtime;
  onRuntime?: (s: Runtime) => void;
}) {
  const [app, setApp] = useState("");
  const [launchItemId, setLaunchItemId] = useState("");
  const [launchThread, setLaunchThread] = useState("");
  const [launchThreadNonce, setLaunchThreadNonce] = useState(0);
  const [homeRequest, setHomeRequest] = useState(0);
  const [locked, setLocked] = useState(!creator);
  const [poweredOff, setPoweredOff] = useState(false);
  const [finalCallStage, setFinalCallStage] = useState("");
  const [finaleMessageCount, setFinaleMessageCount] = useState(0);
  const [pinOpen, setPinOpen] = useState(false);
  const [quickCamera, setQuickCamera] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const appSnapshots = useRef(new Map<string, HTMLElement>());
  const [banner, setBanner] = useState("");
  const noticesSeen = useRef(0);
  const restoredSession = useRef(false);
  const [contextApp, setContextApp] = useState("");
  const [deviceScale, setDeviceScale] = useState(0.84);
  const shell = useRef<HTMLDivElement>(null);
  const gesture = useRef({ x: 0, y: 0, time: 0, zone: "" });
  const [launchOrigin, setLaunchOrigin] = useState(screenOrigin);

  const beginUnlock = () => {
    setPinError("");
    setQuickCamera(false);
    if (work.phone.passcode) setPinOpen(true);
    else unlock();
  };
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const gestureConsumed = useRef(false);
  const [pinError, setPinError] = useState("");
  const [folder, setFolder] = useState("");
  const [panel, setPanel] = useState("");
  const [own, setOwn] = useState(() => initialRuntime(work));
  const [ready, setReady] = useState(creator || !!external);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    const el = shell.current;
    if (!el) return;
    const fit = () => {
      setDeviceScale(
        Math.max(
          0.4,
          Math.min(
            1,
            (el.parentElement!.clientWidth - 24) / 407,
            (window.innerHeight - (creator ? 170 : external ? 150 : 40)) / 866,
          ),
        ),
      );
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement!);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [creator, ready]);
  const s = external ?? own;
  const runtimeRef = useRef(s);
  useEffect(() => {
    setFinalCallStage(typeof s.variables.finalCallStage === "string" ? s.variables.finalCallStage : "");
    setFinaleMessageCount(typeof s.variables.finaleMessageCount === "number" ? s.variables.finaleMessageCount : 0);
  }, [s.variables.finalCallStage, s.variables.finaleMessageCount]);
  useEffect(() => {
    setPoweredOff(s.variables.phonePoweredOff === true);
  }, [s.variables.phonePoweredOff]);
  runtimeRef.current = s;
  const update = (next: Runtime) => {
    runtimeRef.current = next;
    setOwn(next);
    onRuntime?.(next);
  };
  const transitionFinale = (stage: string, count?: number) => {
    setFinalCallStage(stage);
    if (count !== undefined) setFinaleMessageCount(count);
    const current = runtimeRef.current;
    update({
      ...current,
      variables: {
        ...current.variables,
        finalCallStage: stage,
        ...(count === undefined ? {} : { finaleMessageCount: count }),
        ...(stage === "ended" ? { phonePoweredOff: true } : {}),
      },
    });
  };
  const finishFinale = () => {
    transitionFinale("ended", 3);
    setBanner("");
    setPoweredOff(true);
    setApp("");
    setPanel("");
    setLocked(true);
    setPinOpen(false);
  };
  const startFinaleMessages = () => {
    transitionFinale("messages", 0);
    setApp("");
    setPanel("");
    setLocked(false);
    setBanner("");
    const messages = [
      "KakaoTalk：未知：我知道你在看",
      "KakaoTalk：未知：你是怎么拿到这部手机的？",
      "KakaoTalk：未知：下一个就是你",
    ];
    messages.forEach((message, index) => {
      window.setTimeout(() => {
        const current = runtimeRef.current;
        const stage = current.variables.finalCallStage === "chat" ? "chat" : "messages";
        const next = {
          ...current,
          variables: { ...current.variables, finalCallStage: stage, finaleMessageCount: index + 1 },
          notifications: current.notifications.includes(message)
            ? current.notifications
            : [...current.notifications, message],
        };
        update(next);
        setFinalCallStage(stage);
        setFinaleMessageCount(index + 1);
        setBanner(message);
        if (index === messages.length - 1) window.setTimeout(finishFinale, 2200);
      }, 900 + index * 2200);
    });
  };
  const answerFinalCall = () => {
    transitionFinale("answer-line-1");
    setLocked(false);
    window.setTimeout(() => transitionFinale("answer-line-2"), 2100);
    window.setTimeout(finishFinale, 4700);
  };
  const pushNotification = (message: string) => {
    const current = runtimeRef.current;
    if (current.variables.naverBreakingNoticeQueued === true) return;
    const next: Runtime = {
      ...current,
      variables: { ...current.variables, naverBreakingNoticeQueued: true },
      notifications: [...current.notifications, message],
    };
    noticesSeen.current = next.notifications.length;
    update(next);
    if (!locked && work.phone.notifications) {
      setBanner(message);
      window.setTimeout(() => setBanner((active) => active === message ? "" : active), 6500);
    }
  };
  useEffect(() => {
    let active = true;
    if (creator || external) return;
    void db.saves
      .get(work.id)
      .then((saved) => {
        if (!active) return;
        if (saved) {
          // Keep the player's story progress across published app revisions.
          const notice = "KakaoTalk：李灿：然竣，我给你发的那个帖子你看了吗？";
          const restored = {
            ...saved.state,
            revision: work.updatedAt,
            variables: { ...saved.state.variables, kktLeeNoticeQueuedV2: true },
            notifications: saved.state.notifications.filter((item) => item !== notice),
          };
          restoredSession.current = true;
          setOwn(restored);
          // Reopening a saved story must never replay the opening KakaoTalk alert.
          noticesSeen.current = restored.notifications.length;
        } else {
          const fresh = dispatch(work, initialRuntime(work), "start");
          setOwn(fresh);
          noticesSeen.current = fresh.notifications.length;
        }
        setReady(true);
      })
      .catch(() => {
        const fresh = dispatch(work, initialRuntime(work), "start");
        setOwn(fresh);
        noticesSeen.current = fresh.notifications.length;
        setLoadError("无法读取本地存档。本次仍可游玩。");
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [work.id, work.updatedAt, creator, external]);
  useEffect(() => {
    if (!creator && !external && ready)
      void db.saves
        .put({ id: work.id, state: own })
        .catch(() => setLoadError("存档失败，请检查浏览器存储权限。"));
  }, [own, creator, work.id, external, ready]);
  useEffect(() => {
    if (creator || !ready) return;
    const interval = setInterval(() => {
      const previous = runtimeRef.current;
      const next = advance(work, previous, 1000);
      runtimeRef.current = next;
      const changed =
        next.time !== previous.time ||
        next.trace.join() !== previous.trace.join() ||
        (next.scheduled?.length ?? 0) !== (previous.scheduled?.length ?? 0) ||
        (next.scheduled?.length ?? 0) > 0 ||
        Math.floor((next.elapsedMs ?? 0) / 5000) !==
          Math.floor((previous.elapsedMs ?? 0) / 5000);
      if (changed) update(next);
    }, 1000);
    return () => clearInterval(interval);
  }, [creator, ready, work.id, work.updatedAt]);
  const event = (event: string, target: string) => {
    if (!creator) update(dispatch(work, runtimeRef.current, event, target));
  };
  const restartStory = () => {
    if (creator || external) return;
    const fresh = dispatch(work, initialRuntime(work), "start");
    setFinalCallStage("");
    setFinaleMessageCount(0);
    setPoweredOff(false);
    restoredSession.current = false;
    noticesSeen.current = 0;
    appSnapshots.current.clear();
    update(fresh);
    deviceLayout.reset();
    void db.saves
      .put({ id: work.id, state: fresh })
      .catch(() => setLoadError("重新开始后存档失败，请检查浏览器存储权限。"));
    setApp("");
    setLocked(true);
    setPinOpen(false);
    setPinError("");
    setPanel("");
    setBanner("");
    setKeyboard(false);
    setFolder("");
    setContextApp("");
    setRecent([]);
  };
  const captureApp = () => {
    if (!app) return;
    const current = shell.current?.querySelector<HTMLElement>(".app-screen");
    if (!current) return;
    const snapshot = current.cloneNode(true) as HTMLElement;
    snapshot.style.transform = "none";
    snapshot.style.opacity = "1";
    snapshot.style.filter = "none";
    snapshot.style.borderRadius = "0";
    snapshot.querySelectorAll("audio").forEach((el) => el.remove());
    snapshot.querySelectorAll("video").forEach((el) => {
      el.removeAttribute("autoplay");
      el.removeAttribute("src");
    });
    snapshot.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    appSnapshots.current.set(app, snapshot);
    for (const id of appSnapshots.current.keys())
      if (!recent.includes(id) && id !== app) appSnapshots.current.delete(id);
  };
  const yearEndLocked = s.variables.yearEndLocked === true;
  const open = (id: string, itemId = "", thread = "") => {
    if (finalCallStage) return;
    if (yearEndLocked && id !== "mail") return;
    if (!work.apps.some((a) => a.id === id && a.installed)) return;
    setLaunchItemId(itemId);
    setLaunchThread(thread);
    if (thread) setLaunchThreadNonce((value) => value + 1);
    setApp(id);
    setKeyboard(false);
    setRecent((v) => [id, ...v.filter((a) => a !== id)].slice(0, 8));
    setFolder("");
    setPanel("");
    onOpen?.(id);
    event("openApp", id);
  };
  const openNotification = (message: string, index = runtimeRef.current.notifications.indexOf(message)) => {
    if (message.startsWith("KakaoTalk：未知：") && (finalCallStage === "messages" || finalCallStage === "chat")) {
      transitionFinale("chat", finaleMessageCount);
      setBanner("");
      return;
    }
    if (finalCallStage) return;
    if (runtimeRef.current.variables.yearEndLocked === true) return;
    if (index >= 0) dismissNotice(index);
    setBanner("");
    setLocked(false);
    setPinOpen(false);
    if (message.startsWith("KakaoTalk：")) {
      open("kakao", "", message.split("：")[1] || "");
      return;
    }
    if (message.startsWith("邮件：")) {
      open("mail");
      return;
    }
    if (message.startsWith("日历：")) {
      open("calendar");
      return;
    }
    if (message.startsWith("备忘录：")) {
      open("notes", "note-investigation-20260904");
      return;
    }
    const target = notificationContent(message, work.apps).appId;
    const itemId = message.includes("知名作家被发现在家中遇害") ? "naver-breaking-20260903" : "";
    open(target, itemId);
  };
  const installedApps = work.apps.filter((a) => a.installed);
  const apps = installedApps.filter((a) => a.visible);
  const unlock = (pin = "") => {
    if (!work.phone.passcode || pin === work.phone.passcode) {
      setLocked(false);
      setPinOpen(false);
      event("password", pin);
      if (runtimeRef.current.variables.yearEndLocked === true) {
        setApp("mail");
        setLaunchItemId("");
        setPanel("");
        setFolder("");
        setBanner("");
      }
    } else {
      setPinError("密码不正确");
      setPinOpen(true);
    }
  };
  useEffect(() => {
    if (app && !work.apps.some((a) => a.id === app && a.installed)) setApp("");
  }, [app, work.apps]);
  const displayTime = creator ? work.phone.time : s.time || work.phone.time;
  const plugin = getApp(app);
  useEffect(() => {
    if (locked) return;
    const count = s.notifications.length;
    if (work.phone.notifications && count > noticesSeen.current) {
      setBanner(s.notifications.at(-1) || "");
      const timer = setTimeout(() => setBanner(""), 6500);
      noticesSeen.current = count;
      return () => clearTimeout(timer);
    }
    noticesSeen.current = count;
  }, [s.notifications.length, locked, work.phone.notifications]);
  useEffect(() => {
    if (creator || external || !ready || restoredSession.current) return;
    const current = runtimeRef.current;
    const kakaoUi = s.ui?.kakao ?? {};
    const sentMessages = kakaoUi.mymyKktSentV4;
    const replyFlow = kakaoUi.mymyKktLeeReplyFlowV4;
    const alreadyStartedChat =
      (Array.isArray(sentMessages) && sentMessages.length > 0) ||
      (typeof replyFlow === "string" && replyFlow !== "idle");
    const notice = "KakaoTalk：李灿：然竣，我给你发的那个帖子你看了吗？";
    if (alreadyStartedChat) {
      const notifications = current.notifications.filter((item) => item !== notice);
      if (
        s.variables.kktLeeNoticeQueuedV2 !== true ||
        notifications.length !== current.notifications.length
      ) {
        update({
          ...current,
          variables: { ...current.variables, kktLeeNoticeQueuedV2: true },
          notifications,
        });
      }
      return;
    }
    if (
      s.variables.kktLeeNoticeQueuedV2 === true ||
      current.notifications.includes(notice)
    ) return;
    const notifications = [...current.notifications, notice];
    noticesSeen.current = Math.max(0, notifications.length - 1);
    update({
      ...current,
      variables: { ...current.variables, kktLeeNoticeQueuedV2: true },
      notifications,
    });
    if (!locked && work.phone.notifications) {
      setBanner(notice);
      window.setTimeout(() => setBanner((active) => active === notice ? "" : active), 6500);
    }
  }, [
    creator,
    external,
    ready,
    s.variables.kktLeeNoticeQueuedV2,
    s.ui?.kakao,
    locked,
    work.phone.notifications,
  ]);
  const dismissNotice = (index: number) =>
    update({
      ...runtimeRef.current,
      notifications: runtimeRef.current.notifications.filter(
        (_, i) => i !== index,
      ),
    });
  if (!ready) return <div className="phone-loading">正在恢复进度…</div>;
  return (
    <div
      ref={shell}
      style={{ "--phone-scale": deviceScale } as CSSProperties}
      className={`phone-shell ios18 ${work.phone.theme === "dark" ? "dark-phone" : ""}`}
    >
      <KeyboardContext.Provider value={setKeyboard}>
        <div
          className={`phone-screen ${work.phone.wallpaper.startsWith("https://") ? "wallpaper-custom" : `wallpaper-${work.phone.wallpaper}`} ${locked ? "is-locked" : ""} ${app ? "in-app" : ""} ${keyboard ? "keyboard-open" : ""}`}
          style={work.phone.wallpaper.startsWith("https://") ? { backgroundImage: `url("${work.phone.wallpaper}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}
          data-app={app}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            gestureConsumed.current = false;
            const button = (e.target as HTMLElement).closest<HTMLElement>(
              "[data-app-id]",
            );
            if (button && !finalCallStage) {
              pressTimer.current = setTimeout(() => {
                gestureConsumed.current = true;
                setContextApp(button.dataset.appId || "");
              }, 550);
            }
            const box = e.currentTarget.getBoundingClientRect(),
              x = (e.clientX - box.left) / deviceScale,
              y = (e.clientY - box.top) / deviceScale;
            gesture.current = {
              x,
              y,
              time: Date.now(),
              zone: y < 58 ? "top" : y > 818 ? "bottom" : locked ? "lock" : "",
            };
          }}
          onPointerMove={(e) => {
            if (Math.abs(e.movementX) > 5 || Math.abs(e.movementY) > 5)
              clearTimeout(pressTimer.current);
          }}
          onPointerCancel={() => clearTimeout(pressTimer.current)}
          onPointerUp={(e) => {
            clearTimeout(pressTimer.current);
            if (finalCallStage || runtimeRef.current.variables.yearEndLocked === true) return;
            const box = e.currentTarget.getBoundingClientRect(),
              y = (e.clientY - box.top) / deviceScale,
              g = gesture.current;
            const dy = y - g.y;
            if (g.zone === "top" && dy > 65)
              setPanel(g.x > 230 ? "control" : "notification");
            else if ((g.zone === "bottom" || g.zone === "lock") && dy < -55) {
              gestureConsumed.current = true;
              if (!locked) captureApp();
              setKeyboard(false);
              if (panel) {
                setPanel("");
              } else if (locked) {
                beginUnlock();
              } else if (g.zone === "bottom" && Date.now() - g.time > 450) {
                captureApp();
                setPanel("switcher");
              } else {
                setApp("");
                setPanel("");
                setFolder("");
              }
            }
          }}
          onClickCapture={(e) => {
            const target = (e.target as HTMLElement).closest(
              ".home-app-grid button,.dock button",
            );
            if (target) {
              setLaunchOrigin(
                readLauncherOrigin(target as HTMLElement, e.currentTarget),
              );
            }
          }}
        >
          <div className="wallpaper-orb orb-one" />
          <div className="wallpaper-orb orb-two" />
          <div className="status-bar">
            <button
              onClick={() => {
                if (finalCallStage || runtimeRef.current.variables.yearEndLocked === true) return;
                setPanel(panel === "notification" ? "" : "notification");
              }}
              className="status-time"
              aria-label="通知中心"
            >
              {displayTime}
              <StatusGlyph kind="silent" />
            </button>
            <div className="dynamic-island" />
            <button
              className="signals"
              onClick={() => {
                if (runtimeRef.current.variables.yearEndLocked === true) return;
                setPanel(panel === "control" ? "" : "control");
              }}
              aria-label="控制中心"
            >
              <StatusGlyph kind="cellular" />
              <StatusGlyph kind="wifi" />
              <span
                className={`ios-battery${work.phone.battery <= 20 ? " low-battery" : ""}`}
              >
                <span style={{ width: `${work.phone.battery}%` }} />
                <b>{work.phone.battery}</b>
              </span>
            </button>
          </div>
          <AnimatePresence mode="wait">
            {locked && !(quickCamera && app === "camera") ? (
              <DeviceLock
                work={work}
                time={displayTime}
                date={s.date || work.phone.date}
                notices={s.notifications}
                onDismiss={dismissNotice}
                onOpenNotification={(index) => {
                  const message = runtimeRef.current.notifications[index];
                  if (message) openNotification(message, index);
                }}
                pinOpen={pinOpen}
                setPinOpen={setPinOpen}
                error={pinError}
                onUnlock={unlock}
                onLight={() => {
                  if (runtimeRef.current.variables.yearEndLocked === true) return;
                  setPanel("light");
                }}
                onCamera={() => {
                  if (runtimeRef.current.variables.yearEndLocked === true) return;
                  setQuickCamera(true);
                  open("camera");
                }}
              />
            ) : app && app !== "appstore" ? (
              <AppWindow
                key={app}
                className={`app-screen engine-${plugin.engine} skin-${app}`}
                creator={creator}
                origin={launchOrigin}
              >
                <AppContent
                  app={plugin}
                  name={
                    work.apps.find((a) => a.id === app)?.name ?? plugin.name
                  }
                  items={[
                    ...(work.data[app] ?? []),
                    ...(s.messages[app] ?? []),
                  ]}
                  creator={creator}
                  state={s}
                  onRead={(id) => event("read", id)}
                  onEdit={(item) => onEdit?.(app, item)}
                  onAdd={() => onAdd?.(app)}
                  onBack={() => {
                    const current = runtimeRef.current;
                    if (current.variables.yearEndLocked === true && app === "mail" && current.read.includes("mail-youth-20261231")) {
                      transitionFinale("ringing");
                      setApp("");
                      setPanel("");
                      setLocked(false);
                      setBanner("");
                      return;
                    }
                    if (finalCallStage || current.variables.yearEndLocked === true) return;
                    const newsWasRead = current.read.includes("naver-breaking-20260903");
                    if (current.variables.yearEndLocked === true) return;
                    if (app === "naver" && newsWasRead && current.variables.directorUnlocked !== true) {
                      const updatedUi = {
                        ...current.ui,
                        kakao: { ...current.ui?.kakao, directorUnlocked: true },
                      };
                      const next = dispatch(work, { ...current, ui: updatedUi }, "variable", "ui:naver:directorUnlocked");
                      const notice = "KakaoTalk：局长：这起案件现在正式交由我们跟进。明天去一趟案发地，现场情况需要你亲自确认。";
                      next.variables = { ...next.variables, directorUnlocked: true };
                      if (!next.notifications.includes(notice)) next.notifications = [...next.notifications, notice];
                      noticesSeen.current = Math.max(0, next.notifications.length - 1);
                      update(next);
                      if (!locked && work.phone.notifications) {
                        setBanner(notice);
                        window.setTimeout(() => setBanner((active) => active === notice ? "" : active), 6500);
                      }
                    }
                    if (
                      app === "mail" &&
                      current.read.includes("mail-kai-record") &&
                      current.variables.juniorConcernUnlocked !== true
                    ) {
                      const notice = "KakaoTalk：后辈：前辈 您一个人真的没问题吗？";
                      const updatedUi = {
                        ...current.ui,
                        kakao: { ...current.ui?.kakao, juniorConcernUnlocked: true },
                      };
                      const next = {
                        ...current,
                        ui: updatedUi,
                        variables: { ...current.variables, juniorConcernUnlocked: true },
                        notifications: current.notifications.includes(notice)
                          ? current.notifications
                          : [...current.notifications, notice],
                      };
                      noticesSeen.current = Math.max(0, next.notifications.length - 1);
                      update(next);
                      if (!locked && work.phone.notifications) {
                        setBanner(notice);
                        window.setTimeout(() => setBanner((active) => active === notice ? "" : active), 6500);
                      }
                    }
                    setApp("");
                  }}
                  initialItemId={launchItemId}
                  initialThread={launchThread}
                  initialThreadNonce={launchThreadNonce}
                  onOpenApp={(id, itemId) => {
                    if (finalCallStage) return;
                    if (runtimeRef.current.variables.yearEndLocked === true && id !== "mail") return;
                    setLaunchItemId(itemId || "");
                    setLaunchThread("");
                    setApp(id);
                    setLaunchOrigin(screenOrigin);
                  }}
                  onSettings={onSettings}
                  onRestart={restartStory}
                  onNotify={pushNotification}
                  onUi={(key, value) => {
                    const current = runtimeRef.current;
                    const updatedUi = {
                      ...current.ui,
                      [app]: { ...current.ui?.[app], [key]: value },
                    };
                    if (key === "directorUnlocked" && value === true) {
                      updatedUi.kakao = { ...current.ui?.kakao, directorUnlocked: true };
                    }
                    if (key === "juniorConcernUnlocked" && value === true) {
                      updatedUi.kakao = { ...current.ui?.kakao, juniorConcernUnlocked: true };
                    }
                    const next = dispatch(
                      work,
                      {
                        ...current,
                        ui: updatedUi,
                      },
                      "variable",
                      `ui:${app}:${key}`,
                    );
                    const variables = { ...next.variables };
                    let notice = "";
                    if (key === "directorUnlocked" && value === true) {
                      variables.directorUnlocked = true;
                      notice = "KakaoTalk：局长：这起案件现在正式交由我们跟进。明天去一趟案发地，现场情况需要你亲自确认。";
                    } else if (key === "caseCalendarUnlocked" && value === true) {
                      variables.caseCalendarUnlocked = true;
                      notice = "日历：9月4日前往案发地调查";
                    } else if (key === "juniorUnlocked" && value === true) {
                      variables.day2Unlocked = true;
                      variables.juniorUnlocked = true;
                      notice = "KakaoTalk：后辈：前辈 你让我调查的六年前的案件信息我都发给你了。";
                    } else if (key === "kaiUnlocked" && value === true) {
                      variables.kaiUnlocked = true;
                      notice = "KakaoTalk：休宁凯：哥，我刚刚在忙，你打电话过来什么事？";
                    } else if (key === "kaiMailUnlocked" && value === true) {
                      variables.kaiMailUnlocked = true;
                      notice = "邮件：收到来自 kaikamal0814@gmail.com 的新邮件";
                    } else if (key === "juniorConcernUnlocked" && value === true) {
                      variables.juniorConcernUnlocked = true;
                      notice = "KakaoTalk：后辈：前辈 您一个人真的没问题吗？";
                    } else if (key === "memoUnlocked" && value === true) {
                      variables.memoUnlocked = true;
                      notice = "备忘录：调查笔记";
                    } else if (key === "yearEndMemoRead" && value === true) {
                      variables.yearEndMemoRead = true;
                      setBanner("电量不足：手机电量即将耗尽");
                      window.setTimeout(() => {
                        const latest = runtimeRef.current;
                        update({
                          ...latest,
                          variables: {
                            ...latest.variables,
                            phonePoweredOff: true,
                            yearEndSequenceReady: true,
                          },
                        });
                        setBanner("");
                        setPoweredOff(true);
                        setApp("");
                        setPanel("");
                        setLocked(true);
                      }, 2600);
                    }
                    next.variables = variables;
                    if (notice && !next.notifications.includes(notice))
                      next.notifications = [...next.notifications, notice];
                    noticesSeen.current = Math.max(0, next.notifications.length - (notice ? 1 : 0));
                    update(next);
                    if (notice && !locked && work.phone.notifications) {
                      setBanner(notice);
                      window.setTimeout(() => setBanner((active) => active === notice ? "" : active), 6500);
                    }
                    if (key === "caseCalendarUnlocked" && value === true) {
                      window.setTimeout(() => {
                        const latest = runtimeRef.current;
                        update({
                          ...latest,
                          variables: { ...latest.variables, phonePoweredOff: true },
                        });
                        setPoweredOff(true);
                      }, 3600);
                    }
                  }}
                  work={work}
                />
              </AppWindow>
            ) : (
              <HomeLauncher
                key={
                  "home-" + homeRequest + (app === "appstore" ? "store" : "")
                }
                storeOpen={app === "appstore"}
                closeStore={() => setApp("")}
                work={work}
                layout={deviceLayout.layout}
                change={deviceLayout.change}
                importLayout={deviceLayout.importLayout}
                error={deviceLayout.error}
                open={open}
                onFolder={(name) => { if (!finalCallStage) setFolder(name); }}
                search={() => { if (!finalCallStage) setPanel("search"); }}
                time={displayTime}
                icon={(a, small) => (
                  <AppIcon
                    key={a.id}
                    id={a.id}
                    name={small ? undefined : a.name}
                    small={small}
                    custom={a.icon}
                    date={work.phone.date}
                    time={s.time}
                  />
                )}
                clearApp={(id) =>
                  update({
                    ...runtimeRef.current,
                    messages: Object.fromEntries(
                      Object.entries(runtimeRef.current.messages).filter(
                        ([app]) => app !== id,
                      ),
                    ),
                  })
                }
              />
            )}
          </AnimatePresence>
          {folder && (
            <div className="folder-overlay" onClick={() => setFolder("")}>
              <h2>{folder}</h2>
              <div className="folder-apps" onClick={(e) => e.stopPropagation()}>
                {apps
                  .filter((a) => a.folder === folder)
                  .map((a) => (
                    <button key={a.id} onClick={() => open(a.id)}>
                      <AppIcon id={a.id} name={a.name} custom={a.icon} />
                    </button>
                  ))}
              </div>
              <button className="glass-btn" onClick={() => setFolder("")}>
                关闭文件夹
              </button>
            </div>
          )}
          {panel === "control" && (
            <ControlCenter
              battery={work.phone.battery}
              network={work.phone.network}
              close={() => setPanel("")}
            />
          )}
          {panel && panel !== "control" && panel !== "switcher" && (
            <div
              className={`system-panel ${panel === "light" ? "flash-on" : ""}`}
            >
              <button className="panel-close" onClick={() => setPanel("")}>
                关闭 <ChevronLeft size={14} />
              </button>
              {panel === "notification" ? (
                <>
                  <h2>通知中心</h2>
                  {work.phone.notifications && s.notifications.length ? (
                    <SystemNotifications
                      notices={s.notifications}
                      apps={work.apps}
                      onOpen={(index) => {
                        const message = runtimeRef.current.notifications[index];
                        setPanel("");
                        if (message) openNotification(message, index);
                      }}
                      onDismiss={dismissNotice}
                    />
                  ) : (
                    <p>没有新通知</p>
                  )}
                </>
              ) : panel === "search" ? (
                <>
                  <h2>搜索 App</h2>
                  <AppSearch apps={installedApps} open={open} />
                </>
              ) : (
                <h2>手电筒已打开</h2>
              )}
            </div>
          )}
          {!creator && s.choices.length > 0 && !locked && (
            <div className="story-overlay">
              <span className="eyebrow">故事来到一个岔路口</span>
              <h3>你会如何选择？</h3>
              {s.choices.map((c) => (
                <button
                  key={c.target}
                  onClick={() => update(choose(work, s, c.target))}
                >
                  {c.label}
                  <ArrowUp size={15} />
                </button>
              ))}
            </div>
          )}
          {!creator && s.endings.length > 0 && !locked && (
            <div className="story-overlay ending">
              <span className="eyebrow">ENDING · {s.endings.length}</span>
              <h2>故事在这里停泊。</h2>
              <p>{s.endings[s.endings.length - 1]}</p>
              <button
                onClick={() => {
                  update(dispatch(work, initialRuntime(work), "start"));
                  setApp("");
                  setLocked(true);
                }}
              >
                重新开始
              </button>
            </div>
          )}
          {!creator && s.incomingCall && (
            <div className="incoming-call-screen">
              <small>
                {s.incomingCall.status === "ringing" ? "来电" : "通话中"} ·
                作品内模拟
              </small>
              <div className="incoming-avatar">
                {s.incomingCall.caller.slice(0, 1)}
              </div>
              <h2>{s.incomingCall.caller}</h2>
              {s.incomingCall.status === "answered" &&
                (() => {
                  const record = work.data.phone?.find(
                    (i) => i.id === s.incomingCall?.target,
                  );
                  return record?.kind === "audio" && safeMedia(record.media) ? (
                    <audio controls src={safeMedia(record.media)} />
                  ) : (
                    <p>这是一通虚构来电。</p>
                  );
                })()}
              <div className="incoming-actions">
                <button
                  className="decline-call"
                  onClick={() => {
                    const call = runtimeRef.current.incomingCall;
                    if (call)
                      update(
                        dispatch(
                          work,
                          { ...runtimeRef.current, incomingCall: null },
                          call.status === "ringing"
                            ? "callDeclined"
                            : "callEnded",
                          call.target || call.caller,
                        ),
                      );
                  }}
                >
                  <PhoneIcon size={25} />
                  <span>
                    {s.incomingCall.status === "ringing" ? "拒接" : "挂断"}
                  </span>
                </button>
                {s.incomingCall.status === "ringing" && (
                  <button
                    className="accept-call"
                    onClick={() => {
                      const call = runtimeRef.current.incomingCall;
                      if (call)
                        update(
                          dispatch(
                            work,
                            {
                              ...runtimeRef.current,
                              incomingCall: { ...call, status: "answered" },
                            },
                            "callAnswered",
                            call.target || call.caller,
                          ),
                        );
                    }}
                  >
                    <PhoneIcon size={25} />
                    <span>接听</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {banner && (!locked || yearEndLocked) && (
            <button
              className="device-banner"
              onClick={() => {
                openNotification(banner);
              }}
            >
              <AppIcon
                id={notificationContent(banner, work.apps).appId}
                small
              />
              <span>
                <strong>{notificationContent(banner, work.apps).title}</strong>
                <span>{notificationContent(banner, work.apps).body}</span>
              </span>
            </button>
          )}
          {panel === "switcher" && (
            <div className="device-switcher">
              <div className="switcher-cards">
                {recent
                  .filter(
                    (id) =>
                      installedApps.some((a) => a.id === id) &&
                      appSnapshots.current.has(id),
                  )
                  .map((id) => (
                    <button
                      className="recent-app-card"
                      key={id}
                      onClick={() => open(id)}
                    >
                      <span className="recent-app-label">
                        <AppIcon id={id} small />
                        <strong>
                          {work.apps.find((a) => a.id === id)?.name}
                        </strong>
                      </span>
                      <span className="recent-app-window">
                        <span
                          className="recent-app-snapshot"
                          aria-hidden="true"
                          inert
                          ref={(el) => {
                            const snapshot = appSnapshots.current.get(id);
                            if (el && snapshot)
                              el.replaceChildren(snapshot.cloneNode(true));
                          }}
                        />
                      </span>
                    </button>
                  ))}
              </div>
              <button className="switcher-done" onClick={() => setPanel("")}>
                完成
              </button>
            </div>
          )}
          {contextApp && (
            <div
              className="home-context-shade"
              onClick={() => setContextApp("")}
            >
              <div className="home-context-menu">
                <AppIcon id={contextApp} />
                <strong>
                  {work.apps.find((a) => a.id === contextApp)?.name}
                </strong>
                <button
                  onClick={() => {
                    open(contextApp);
                    setContextApp("");
                  }}
                >
                  打开 App
                </button>
                <button
                  onClick={() => {
                    setContextApp("");
                    setPanel("search");
                  }}
                >
                  在 App 库中查看
                </button>
                <button onClick={() => setContextApp("")}>取消</button>
              </div>
            </div>
          )}
          {poweredOff && finalCallStage !== "ended" && (
            <button
              type="button"
              aria-label="开机"
              onClick={() => {
                const current = runtimeRef.current;
                if (current.variables.yearEndSequenceReady === true) {
                  const burst = [
                    "电话：来自妈妈的未接来电",
                    "KakaoTalk：妈妈：你在哪里？怎么一直不接电话？",
                    "电话：来自局长的未接来电",
                    "KakaoTalk：局长：联系不上你，看到消息马上回复。",
                    "电话：来自后辈的未接来电",
                    "KakaoTalk：后辈：前辈？您现在在哪里？怎么不回消息？",
                    "电话：来自李灿的未接来电",
                    "KakaoTalk：李灿：哥 你怎么不回消息？出什么事了？",
                    "电话：来自休宁凯的未接来电",
                    "KakaoTalk：休宁凯：哥？电话怎么打不通？你去哪了？",
                    "KakaoTalk：妈妈：看到消息给我回个电话，别让我担心。",
                    "NAVER新闻：警察失踪案三个月仍未破案",
                  ];
                  const next = {
                    ...current,
                    date: "2026-12-31",
                    time: "22:00",
                    clockRemainderMs: 0,
                    variables: {
                      ...current.variables,
                      phonePoweredOff: false,
                      yearEndSequenceReady: false,
                      yearEndNewsUnlocked: true,
                      yearEndLocked: true,
                      yearEndEmailUnlocked: true,
                      juniorUnlocked: false,
                      kaiMailUnlocked: false,
                    },
                    notifications: burst,
                  };
                  noticesSeen.current = burst.length;
                  update(next);
                  setPoweredOff(false);
                  setApp("");
                  setPanel("");
                  setFolder("");
                  setBanner("");
                  setLocked(true);
                  setPinOpen(false);
                  burst.forEach((message, index) => {
                    window.setTimeout(() => setBanner(message), 900 + index * 1250);
                  });
                  window.setTimeout(() => setBanner(""), 900 + burst.length * 1250 + 1800);
                  return;
                }
                const notice = "KakaoTalk：后辈：前辈 你让我调查的六年前的案件信息我都发给你了。";
                const mailNotice = "邮件：收到来自 buzhongyaodehoubei@gmail.com 的新邮件";
                const next = {
                  ...current,
                  date: "2026-09-04",
                  time: "13:00",
                  clockRemainderMs: 0,
                  variables: {
                    ...current.variables,
                    day2Unlocked: true,
                    juniorUnlocked: true,
                    phonePoweredOff: false,
                  },
                  ui: {
                    ...current.ui,
                    kakao: { ...current.ui?.kakao, juniorUnlocked: true },
                  },
                  notifications: [
                    ...current.notifications.filter((item) => item !== notice && item !== mailNotice),
                    notice,
                    mailNotice,
                  ],
                };
                noticesSeen.current = next.notifications.length;
                update(next);
                if (work.phone.notifications) {
                  setBanner(notice);
                  window.setTimeout(() => setBanner((active) => active === notice ? mailNotice : active), 2600);
                  window.setTimeout(() => setBanner((active) => active === mailNotice ? "" : active), 9100);
                }
                setPoweredOff(false);
                setApp("");
                setPanel("");
                setLocked(true);
                setPinOpen(false);
              }}
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 10000,
                width: "100%",
                height: "100%",
                border: 0,
                borderRadius: 0,
                background: "#000",
                color: "#000",
                cursor: "pointer",
              }}
            >
              <span style={{ opacity: 0 }}>点按开机</span>
            </button>
          )}
          {finalCallStage === "ringing" && (
            <div style={{ position: "absolute", inset: 0, zIndex: 12000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22, background: "linear-gradient(180deg,#24252b,#090a0e)", color: "#fff", padding: 28, textAlign: "center" }}>
              <div style={{ fontSize: 13, opacity: 0.72 }}>来电 · 作品内模拟</div>
              <div style={{ width: 104, height: 104, borderRadius: 60, display: "grid", placeItems: "center", background: "#555861", fontSize: 42 }}>?</div>
              <div><div style={{ fontSize: 29, fontWeight: 600 }}>未知来电</div><div style={{ marginTop: 8, opacity: 0.7 }}>号码未知</div></div>
              <div style={{ display: "flex", gap: 64, marginTop: 42 }}>
                <button onClick={startFinaleMessages} style={{ border: 0, borderRadius: 40, width: 76, height: 76, background: "#ff453a", color: "#fff", fontSize: 13 }}>挂断</button>
                <button onClick={answerFinalCall} style={{ border: 0, borderRadius: 40, width: 76, height: 76, background: "#30d158", color: "#fff", fontSize: 13 }}>接通</button>
              </div>
            </div>
          )}
          {(finalCallStage === "answer-line-1" || finalCallStage === "answer-line-2") && (
            <div style={{ position: "absolute", inset: 0, zIndex: 12000, display: "grid", placeItems: "center", background: "rgba(0,0,0,.94)", color: "#fff", padding: 34, textAlign: "center" }}>
              <p style={{ fontSize: 22, lineHeight: 1.8, fontWeight: 500 }}>{finalCallStage === "answer-line-1" ? "虽然不知道你是怎么拿到这部手机的" : "总之，我找到你了"}</p>
            </div>
          )}
          {finalCallStage === "chat" && (
            <div style={{ position: "absolute", inset: 0, zIndex: 12000, display: "flex", flexDirection: "column", background: "#f5f5f7", color: "#171717", padding: 18 }}>
              <div style={{ padding: "18px 8px", borderBottom: "1px solid #ddd", textAlign: "center", fontWeight: 700 }}>未知 · KakaoTalk</div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 14, padding: "20px 4px" }}>
                {["我知道你在看", "你是怎么拿到这部手机的？", "下一个就是你"].slice(0, finaleMessageCount).map((message, index) => (
                  <div key={index} style={{ alignSelf: "flex-start", maxWidth: "82%", background: "#fff", borderRadius: "16px 16px 16px 4px", padding: "13px 16px", boxShadow: "0 1px 3px rgba(0,0,0,.08)" }}>{message}</div>
                ))}
              </div>
              <div style={{ borderTop: "1px solid #ddd", padding: 14, color: "#888", textAlign: "center" }}>对方正在输入……</div>
            </div>
          )}
          {finalCallStage === "messages" && <div style={{ position: "absolute", inset: 0, zIndex: 8000, pointerEvents: "none" }} />}
          {finalCallStage === "ended" && (
            <div style={{ position: "absolute", inset: 0, zIndex: 13000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, background: "#000", color: "#fff", textAlign: "center", padding: 28 }}>
              <div style={{ fontSize: 12, letterSpacing: 3, opacity: 0.55 }}>END</div>
              <h2 style={{ fontSize: 27, margin: 0 }}>故事结束</h2>
              <p style={{ color: "#aaa", margin: 0 }}>手机已关机</p>
              <button onClick={restartStory} style={{ marginTop: 28, padding: "14px 34px", borderRadius: 24, border: 0, background: "#fff", color: "#111", fontSize: 16, fontWeight: 600 }}>重新开始</button>
            </div>
          )}
          {keyboard && <DeviceKeyboard close={() => setKeyboard(false)} />}
          {loadError && (
            <button className="runtime-error" onClick={() => setLoadError("")}>
              {loadError}
            </button>
          )}
          <button
            className="home-indicator"
            aria-label="返回桌面"
            onClick={() => {
              if (finalCallStage || gestureConsumed.current) return;
              if (locked) {
                beginUnlock();
                return;
              }
              captureApp();
              setHomeRequest((n) => n + 1);
              setKeyboard(false);
              setApp("");
              setFolder("");
              setPanel("");
            }}
          />
          <div className="screen-dimmer" />
          <div className="hardware-reflection" />
        </div>
      </KeyboardContext.Provider>
    </div>
  );
}
function AppSearch({
  apps,
  open,
}: {
  apps: Work["apps"];
  open: (id: string) => void;
}) {
  const [q, set] = useState("");
  return (
    <>
      <input
        autoFocus
        value={q}
        placeholder="App 名称"
        onChange={(e) => set(e.target.value)}
      />
      {apps
        .filter((a) => a.name.toLowerCase().includes(q.toLowerCase()))
        .map((a) => (
          <button
            className="search-result"
            key={a.id}
            onClick={() => open(a.id)}
          >
            <AppIcon id={a.id} small />
            {a.name}
          </button>
        ))}
    </>
  );
}
function Media({ item }: { item: Item }) {
  const src = safeMedia(item.media);
  return src ? (
    item.kind === "audio" ? (
      <audio controls src={src} />
    ) : item.kind === "video" ? (
      <video controls playsInline src={src} />
    ) : (
      <img loading="lazy" src={src} alt={item.title} />
    )
  ) : (
    <div
      className={`original-art art-${item.id.includes("ticket") ? "ticket" : "rain"}`}
    >
      <span>
        {item.id.includes("ticket") ? "城南 / SOUTHBOUND" : "after the rain"}
      </span>
      <strong>{item.id.includes("ticket") ? "09 · 01" : "雨 后"}</strong>
      <small>
        {item.id.includes("ticket")
          ? "16:30 · 一张未完成的约定"
          : "a little moment of quiet"}
      </small>
    </div>
  );
}
function AppContent({
  app,
  name,
  items,
  creator,
  state,
  onRead,
  onEdit,
  onAdd,
  onBack,
  onOpenApp,
  initialItemId,
  initialThread,
  initialThreadNonce,
  onSettings,
  onRestart,
  onUi,
  onNotify,
  work,
}: {
  app: AppPlugin;
  name: string;
  items: Item[];
  creator: boolean;
  state: Runtime;
  onRead: (id: string) => void;
  onEdit: (item: Item) => void;
  onAdd: () => void;
  onBack: () => void;
  onOpenApp: (id: string, itemId?: string) => void;
  initialItemId?: string;
  initialThread?: string;
  initialThreadNonce?: number;
  onSettings?: () => void;
  onRestart?: () => void;
  onUi?: (key: string, value: UiValue) => void;
  onNotify: (message: string) => void;
  work: Work;
}) {
  const [detail, setDetail] = useState<Item | null>(
    () => items.find((item) => item.id === initialItemId) ?? null,
  );
  const handledInitialItem = useRef("");
  useEffect(() => {
    if (!initialItemId || handledInitialItem.current === initialItemId) return;
    const target = items.find((item) => item.id === initialItemId);
    if (target) {
      handledInitialItem.current = initialItemId;
      setDetail(target);
      setNaverComment("");
      setNaverCommentError(false);
    }
  }, [initialItemId, items]);
  const [thread, setThread] = useState(initialThread || "");
  useEffect(() => {
    if (initialThread) setThread(initialThread);
  }, [initialThread, initialThreadNonce]);
  const [tab, setTab] = useState(app.tabs[0]);
  const [q, setQ] = useState("");
  const [pw, setPw] = useState("");
  const [unlocks, setUnlocks] = useState<string[]>([]);
  const [pwError, setPwError] = useState("");
  const [naverComment, setNaverComment] = useState("");
  const [naverCommentError, setNaverCommentError] = useState(false);
  const [likes, setLikes] = useState<string[]>([]);
  const shown = items
    .filter((i) => creator || visible(i, state))
    .filter((i) =>
      i.id !== "naver-breaking-20260903" ||
      state.variables.naverBreakingNoticeQueued === true,
    )
    .filter((i) =>
      (i.title + i.body + i.sender).toLowerCase().includes(q.toLowerCase()),
    );
  const filtered =
    tab === "收藏"
      ? shown.filter((i) => i.favorite)
      : tab === app.tabs[0]
        ? shown
        : shown.filter((i) => i.folder === tab);
  const read = (i: Item) => {
    if (creator) {
      onEdit(i);
      return;
    }
    setDetail(i);
    if (!i.password || unlocks.includes(i.id)) onRead(i.id);
  };
  const chats = [...new Set(shown.map((i) => i.title))];
  const back = () => {
    if (detail) {
      const returnedFromNews = detail.id === "naver-breaking-20260903";
      const returnedFromInvestigationNote =
        app.id === "notes" &&
        detail.id === "note-investigation-20260904" &&
        state.variables.yearEndMemoRead !== true;
      const returnedFromKaiEmail =
        app.id === "mail" &&
        detail.id === "mail-kai-record" &&
        state.read.includes("mail-kai-record") &&
        state.variables.juniorConcernUnlocked !== true;
      setDetail(null);
      if (returnedFromNews && state.variables.directorUnlocked !== true)
        onUi?.("directorUnlocked", true);
      if (returnedFromKaiEmail) onUi?.("juniorConcernUnlocked", true);
      if (returnedFromInvestigationNote) onUi?.("yearEndMemoRead", true);
    } else if (thread) setThread("");
    else onBack();
  };
  const Skin =
    app.id === "wechat"
      ? WeChatSkin
      : app.id === "whatsapp"
        ? WhatsAppSkin
        : (catalogSkins[app.id as keyof typeof catalogSkins] ?? null);
  const detailView = detail ? (
    <div className="phone-content detail-content">
      {detail.password && !creator && !unlocks.includes(detail.id) ? (
        <div className="locked-note">
          <LockKeyhole size={36} />
          <h3>这条内容已锁定</h3>
          <input
            type="password"
            placeholder="内容密码"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <button
            onClick={() => {
              if (pw === detail.password) {
                setUnlocks([...unlocks, detail.id]);
                onRead(detail.id);
                setPwError("");
              } else setPwError("密码不正确");
            }}
          >
            解锁内容
          </button>
          <small>{pwError}</small>
        </div>
      ) : (
        app.id === "naver" ? (
          <article className="naver-post">
            <header className="naver-post-toolbar">
              <button type="button" className="naver-back-mark" aria-label="返回NAVER" onClick={back}>‹</button>
              <strong>帖子详情</strong>
              <span className="naver-toolbar-icons"><Star size={23} /><Share2 size={23} /></span>
            </header>
            <div className="naver-post-main">
              <h2>{detail.title}</h2>
              <p className="naver-post-byline">由 {detail.sender || "NAVER论坛"} 发布于 {detail.time.replaceAll("-", "/")}</p>
              {(detail.media || ["media", "social"].includes(app.engine)) && <Media item={detail} />}
              <div className="naver-post-body">{detail.meta?.url ? <a className="naver-read-body" href={detail.meta.url} target="_blank" rel="noreferrer">点击查看正文</a> : <p>{detail.body}</p>}</div>
              <section className="naver-comments">
                <h3>回复</h3>
                {detail.comments.length ? detail.comments.map((comment, i) => (
                  <div className="naver-reply" key={i}>
                    <span className="naver-reply-avatar">评</span>
                    <div className="naver-reply-content">
                      <strong>匿名用户</strong>
                      <small>No.{i + 1} {detail.time.replaceAll("-", "/")}</small>
                      <p>{comment}</p>
                      <div className="naver-reply-actions"><ThumbsUp size={17} /><span>0</span><span>○</span><Trash2 size={16} /></div>
                    </div>
                  </div>
                )) : <p className="naver-empty-replies">暂时还没有回复，来发表第一条吧。</p>}
                <form className="naver-reply-form" onSubmit={(e) => {
                  e.preventDefault();
                  if (naverComment.trim()) {
                    setNaverCommentError(true);
                    onNotify("NAVER：知名作家被发现在家中遇害");
                  }
                }}>
                  <textarea aria-label="发表评论" placeholder="写下你的回复…" value={naverComment} onChange={(e) => { setNaverComment(e.target.value); setNaverCommentError(false); }} />
                  <button type="submit" disabled={!naverComment.trim()}>发送</button>
                </form>
                {detail.id === "naver-hot-20260822" && naverCommentError && <p className="naver-comment-error" role="status">评论失败，原帖被删除</p>}
              </section>
              
            </div>
          </article>
        ) : (
          <>
            <small className="detail-meta">{detail.time} · {detail.sender}</small>
            <h2>{detail.title}</h2>
            {(detail.media || ["media", "social"].includes(app.engine)) && <Media item={detail} />}
            {app.id === "mail" && (detail.id === "mail-kai-record" || detail.id === "mail-youth-20261231") ? (
              <a
                className="mail-record-link"
                href={detail.id === "mail-youth-20261231" ? "https://write.as/xp5dqdssxdevb" : "https://write.as/08qur65rewn0b"}
                target="_blank"
                rel="noreferrer"
              >
                {detail.id === "mail-youth-20261231" ? "点击查看邮件内容 ↗" : "点击查看休宁凯发送的记录 ↗"}
              </a>
            ) : (
              <RichText value={detail.richText} fallback={detail.body} />
            )}
            <dl className="item-metadata">
              {getFields(app.id).filter((f) => detail.meta?.[f.key]).map((f) => (
                <div key={f.key}><dt>{f.label}</dt><dd>{detail.meta[f.key]}</dd></div>
              ))}
            </dl>
            {detail.folder && <span className="folder-label"><Folder size={12} />{detail.folder}</span>}
            {detail.comments.map((comment, i) => <p key={i} className="comment">{comment}</p>)}
          </>
        )
      )}
    </div>
  ) : null;
  if (Skin)
    return (
      <>
        <div className="catalog-slot" hidden={!!detail}>
          <Suspense fallback={<div className="catalog-loading">正在打开…</div>}>
            <Skin
              appId={app.id}
              owner={work.phone.owner}
              virtualTime={state.time}
              ui={state.ui?.[app.id]}
              onUi={creator ? undefined : onUi}
              name={name}
              items={shown}
              creator={creator}
              onRead={onRead}
              onItem={read}
              onAdd={onAdd}
              onBack={onBack}
              thread={thread}
              onThread={setThread}
              onOpenApp={onOpenApp}
            />
          </Suspense>
        </div>
        {detail &&
          (socialDetailApps.has(app.id) &&
          (!detail.password || unlocks.includes(detail.id)) ? (
            <SocialDetail
              app={app.id}
              item={detail}
              back={back}
              owner={work.phone.owner}
              ui={state.ui?.[app.id]}
              onUi={onUi}
            />
          ) : nativeDetailApps.has(app.id) &&
            (!detail.password || unlocks.includes(detail.id)) ? (
            <NativeDetail app={app.id} item={detail} back={back} />
          ) : (
            <>
              <div className="app-nav">
                <button aria-label="返回" onClick={back}>
                  <ChevronLeft size={23} />
                </button>
                <strong>{detail.title}</strong>
                <span />
              </div>
              {detailView}
            </>
          ))}
      </>
    );
  return (
    <>
      <div className="app-nav">
        <button onClick={back} aria-label="返回">
          <ChevronLeft size={23} />
          {detail || thread ? "返回" : ""}
        </button>
        <strong>{thread || name}</strong>
        <button
          onClick={
            creator
              ? onAdd
              : () =>
                  document
                    .querySelector<HTMLInputElement>(
                      ".app-screen .phone-search input",
                    )
                    ?.focus()
          }
          aria-label={creator ? "新增内容" : "搜索内容"}
        >
          {creator ? <Plus size={22} /> : <Search size={20} />}
        </button>
      </div>
      {app.id === "settings" && !detail ? (
        <NativeSettings
          work={work}
          items={items}
          creator={creator}
          onItem={read}
          onSettings={onSettings}
          onRestart={onRestart}
        />
      ) : app.id === "calculator" && !detail ? (
        <NativeCalculator
          items={shown}
          onRead={read}
          ui={state.ui?.[app.id]}
          onUi={onUi}
        />
      ) : detail ? (
        detailView
      ) : app.engine === "messaging" && thread ? (
        <div className="chat-content">
          <div className="chat-time">2026 年 9 月 1 日</div>
          {shown
            .filter((i) => i.title === thread)
            .map((i) => (
              <button
                key={i.id}
                className={`message-row ${i.outgoing ? "outgoing" : ""}`}
                onClick={() => (creator ? onEdit(i) : onRead(i.id))}
              >
                <span className="avatar">{i.sender.slice(0, 1)}</span>
                <span className="bubble">
                  {i.kind === "image" ||
                  i.kind === "audio" ||
                  i.kind === "video" ? (
                    <Media item={i} />
                  ) : i.kind === "transfer" ? (
                    <span className="transfer">
                      ¥ {i.body}
                      <small>虚构转账记录</small>
                    </span>
                  ) : (
                    i.body
                  )}
                  <small>
                    {i.time.slice(-5)} {i.read ? "✓✓" : ""}
                  </small>
                  {creator && (i.hidden || i.unlock) && (
                    <LockKeyhole size={12} />
                  )}
                </span>
              </button>
            ))}
          {creator ? (
            <button className="chat-compose" onClick={onAdd}>
              ＋ 添加一条消息
            </button>
          ) : (
            <div className="chat-compose muted">
              根据剧情推进，互动回复将在这里出现。
            </div>
          )}
        </div>
      ) : (
        <div
          className={`phone-content ${app.engine === "social" ? "feed-content" : ""}`}
        >
          {app.engine !== "media" && (
            <div className="phone-search">
              <Search size={15} />
              <input
                placeholder={`搜索${name}`}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}
          {app.engine === "messaging" ? (
            chats.map((t) => {
              const list = shown.filter((i) => i.title === t),
                last = list[list.length - 1];
              return (
                <button
                  className="contact-row"
                  key={t}
                  onClick={() => {
                    setThread(t);
                    onRead(t);
                  }}
                >
                  <span className="avatar" style={{ background: app.color }}>
                    {t.slice(0, 1)}
                  </span>
                  <span>
                    <strong>{t}</strong>
                    <p>{last.body}</p>
                  </span>
                  <small>{last.time.slice(-5)}</small>
                </button>
              );
            })
          ) : app.engine === "media" ? (
            <>
              <div className="media-heading">
                <h1>{tab}</h1>
                <p>{filtered.length} 个故事片段</p>
              </div>
              <div className="media-grid">
                {filtered.map((i) => (
                  <button key={i.id} onClick={() => read(i)}>
                    <Media item={i} />
                    <span>
                      {i.title} {creator && i.hidden ? "· 隐藏" : ""}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : app.engine === "social" ? (
            filtered.map((i) => (
              <article className="social-post" key={i.id}>
                <div className="post-author">
                  <span className="avatar" style={{ background: app.color }}>
                    {i.sender.slice(0, 1)}
                  </span>
                  <div>
                    <strong>{i.sender}</strong>
                    <small>{i.time}</small>
                  </div>
                  <button aria-label="查看帖子详情" onClick={() => read(i)}>
                    <MoreHorizontal size={20} />
                  </button>
                </div>
                <button className="post-image" onClick={() => read(i)}>
                  <Media item={i} />
                </button>
                <div className="post-actions">
                  <button
                    aria-label="虚构点赞"
                    onClick={() =>
                      setLikes(
                        likes.includes(i.id)
                          ? likes.filter((id) => id !== i.id)
                          : [...likes, i.id],
                      )
                    }
                  >
                    <Heart
                      size={22}
                      fill={likes.includes(i.id) ? "#d67670" : "none"}
                    />
                  </button>
                  <button aria-label="查看评论" onClick={() => read(i)}>
                    <MessageCircle size={22} />
                  </button>
                  <small>
                    {i.likes + (likes.includes(i.id) ? 1 : 0)} 次虚构喜欢
                  </small>
                </div>
                <button className="post-text" onClick={() => read(i)}>
                  <strong>{i.title}</strong>
                  <p>{i.body}</p>
                </button>
              </article>
            ))
          ) : (
            filtered.map((i) => (
              <button
                key={i.id}
                className={`record-row ${app.engine === "document" ? "document-row" : ""}`}
                onClick={() => read(i)}
              >
                <div className="record-symbol">
                  {app.engine === "records" ? (
                    <app.icon size={20} />
                  ) : (
                    <span>{i.title.slice(0, 1)}</span>
                  )}
                </div>
                <div>
                  <strong>{i.title}</strong>
                  <p>{i.body.split("\n")[0]}</p>
                  <small>
                    {i.time} {i.folder && `· ${i.folder}`}
                  </small>
                </div>
                {i.password || i.hidden ? (
                  <LockKeyhole size={14} />
                ) : (
                  <ChevronLeft className="chevron-right" size={16} />
                )}
              </button>
            ))
          )}
          {!filtered.length && app.engine !== "messaging" && (
            <div className="empty-app">
              <app.icon size={36} />
              <h3>这一页还很安静</h3>
              <p>
                {creator
                  ? "添加属于这个 App 的故事内容。"
                  : "暂时没有可浏览的内容。"}
              </p>
            </div>
          )}
          {creator && (
            <button className="phone-add" onClick={onAdd}>
              <Plus size={15} />
              添加
              {app.engine === "messaging"
                ? "聊天"
                : app.engine === "social"
                  ? "帖子"
                  : app.engine === "media"
                    ? "素材"
                    : "内容"}
            </button>
          )}
        </div>
      )}
      {!detail &&
        !thread &&
        app.id !== "calculator" &&
        app.id !== "settings" && (
          <div className="app-tabs">
            {app.tabs.map((t, i) => (
              <button
                key={t}
                className={tab === t ? "selected" : ""}
                onClick={() => setTab(t)}
              >
                {i === 0 ? (
                  <MessageCircle size={17} />
                ) : i === 1 ? (
                  <Search size={17} />
                ) : (
                  <UsersIcon />
                )}
                <span>{t}</span>
              </button>
            ))}
          </div>
        )}
    </>
  );
}
function UsersIcon() {
  return <PhoneIcon size={17} />;
}
