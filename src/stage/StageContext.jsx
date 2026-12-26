import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BackgroundCanvas } from "./BackgroundCanvas.js";
import { StageEngine, ROUTES, getChoreoSpec, getEditionChoreoSpec } from "./StageEngine.js";
import { ease, makePose } from "./easings.js";

const StageCtx = createContext(null);
const CardRouteCtx = createContext(null);

export function useStage() {
  return useContext(StageCtx);
}

export function StageProvider({ children }) {
  const engineRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const bgCtrlRef = useRef(null);
  const cameraRigRef = useRef(null);

  const [viewport, setViewport] = useState(() => {
    const eng = new StageEngine();
    engineRef.current = eng;
    return eng.viewport;
  });
  const [reducedMotion, setReducedMotionState] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
  const [tiltEnabled, setTiltEnabledState] = useState(true);

  useEffect(() => {
    const eng = engineRef.current;
    if (bgCanvasRef.current && !bgCtrlRef.current) {
      bgCtrlRef.current = new BackgroundCanvas(bgCanvasRef.current);
      bgCtrlRef.current.resize(window.innerWidth, window.innerHeight, eng.viewport);
      eng.setBgCanvas(bgCtrlRef.current);
    }
    if (cameraRigRef.current) {
      eng.setCameraRig(cameraRigRef.current);
    }
    eng.setReducedMotion(reducedMotion);
    eng.start();

    const onResize = () => {
      eng.setViewport(window.innerWidth, window.innerHeight);
      bgCtrlRef.current?.resize(window.innerWidth, window.innerHeight, eng.viewport);
      setViewport({ ...eng.viewport });
    };
    const onPointerMove = (e) => {
      eng.setPointerNormalized(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      eng.stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  const setReducedMotion = (flag) => {
    setReducedMotionState(flag);
    engineRef.current?.setReducedMotion(flag);
  };

  const setTiltEnabled = (flag) => {
    setTiltEnabledState(flag);
    engineRef.current?.setTiltEnabled(flag);
  };

  const value = useMemo(
    () => ({
      engine: engineRef.current,
      viewport,
      reducedMotion,
      setReducedMotion,
      tiltEnabled,
      setTiltEnabled,
    }),
    [viewport, reducedMotion, tiltEnabled]
  );

  return (
    <StageCtx.Provider value={value}>
      <canvas ref={bgCanvasRef} id="bg-stage" aria-hidden="true" />
      <div id="card-stage" className={viewport.narrow ? "is-narrow" : "is-3d"}>
        <div ref={cameraRigRef} id="camera-rig">
          {children}
        </div>
      </div>
    </StageCtx.Provider>
  );
}

/**
 * Keeps the outgoing route physically mounted in "leave" mode while the incoming route flies in.
 * Mirrors `ct()` in the reference demo so cards visibly cross over/behind each other.
 */
export function StageHost({ route, editionKey = "2026", data, renderRoute }) {
  const { engine, viewport, reducedMotion } = useStage();
  const [entries, setEntries] = useState(() => [
    {
      id: route,
      editionKey,
      data,
      instanceKey: `${route}-${editionKey}-0`,
      mode: "enter",
      spec: getChoreoSpec(route, route),
      counter: { n: 0 },
    },
  ]);
  const prevRef = useRef({ route, editionKey });
  const seqRef = useRef(1);
  const timersRef = useRef([]);

  useEffect(() => {
    const prev = prevRef.current;
    const routeChanged = prev.route !== route;
    const editionChanged = prev.editionKey !== editionKey;
    if (!routeChanged && !editionChanged) return;
    prevRef.current = { route, editionKey };

    let spec;
    if (routeChanged) {
      engine?.setRoute(route);
      spec = getChoreoSpec(prev.route, route);
    } else {
      spec = getEditionChoreoSpec(prev.editionKey, editionKey);
    }

    const nextKey = `${route}-${editionKey}-${seqRef.current++}`;

    setEntries((curr) => {
      const kept = curr
        .filter((e) => e.mode !== "parked")
        .map((e) => ({ ...e, mode: "leave", spec }));
      return [
        ...kept,
        {
          id: route,
          editionKey,
          data,
          instanceKey: nextKey,
          mode: "enter",
          spec,
          counter: { n: 0 },
        },
      ];
    });

    const timer = window.setTimeout(() => {
      setEntries((curr) =>
        curr
          .filter((e) => e.instanceKey === nextKey)
          .map((e) => (e.mode === "enter" ? { ...e, mode: "idle" } : e))
      );
    }, reducedMotion ? 0 : spec.leaveMs);

    timersRef.current.push(timer);
  }, [route, editionKey, data, engine, reducedMotion]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  if (viewport.narrow) {
    return (
      <div key={`${route}::${editionKey}`} className="narrow-route-wrap is-edition-enter">
        {renderRoute(route, data)}
      </div>
    );
  }

  return (
    <>
      {entries.map((entry) => {
        const ctxVal = {
          instanceKey: entry.instanceKey,
          mode: entry.mode,
          spec: entry.spec,
          counter: entry.counter,
        };
        const entryData = entry.mode === "leave" ? entry.data : data;
        return (
          <CardRouteCtx.Provider key={entry.instanceKey} value={ctxVal}>
            {renderRoute(entry.id, entryData)}
          </CardRouteCtx.Provider>
        );
      })}
    </>
  );
}

/**
 * Physical 3D plate object managed directly by StageEngine.
 * MUST be rendered as a direct child of #camera-rig (never nested inside another StageCard).
 */
export function StageCard({
  id,
  pose,
  w,
  h,
  className = "",
  style,
  moveMs = 580,
  moveDelay = 0,
  moveEase = ease.expoOut,
  castShadow = true,
  interactive = true,
  label,
  onClick,
  children,
}) {
  const { engine, viewport } = useStage();
  const routeCtx = useContext(CardRouteCtx);
  const elRef = useRef(null);
  const indexRef = useRef(-1);
  if (indexRef.current < 0) {
    indexRef.current = routeCtx ? routeCtx.counter.n++ : 0;
  }

  const fullId = routeCtx ? `${routeCtx.instanceKey}:${id}` : `persist:${id}`;
  const poseKey = `${pose.x},${pose.y},${pose.z},${pose.rx},${pose.ry},${pose.rz},${pose.s},${pose.o}`;
  const mountedRef = useRef(false);

  useLayoutEffect(() => {
    if (!engine || !elRef.current || viewport.narrow) return;
    const target = makePose(pose);
    const enterInfo =
      routeCtx && routeCtx.mode === "enter" && routeCtx.spec
        ? routeCtx.spec.enter({ id, i: indexRef.current, target, w, h })
        : null;

    engine.addCard(fullId, elRef.current, w, h, enterInfo ? enterInfo.pose : target);
    engine.updateCardSize(fullId, w, h, castShadow);
    if (enterInfo) {
      engine.animate(fullId, target, enterInfo.dur, enterInfo.delay, enterInfo.ease);
    }
    mountedRef.current = true;
    return () => {
      engine.removeCard(fullId);
      mountedRef.current = false;
    };
  }, [fullId, engine, viewport.narrow]);

  useEffect(() => {
    if (!engine || !mountedRef.current || viewport.narrow) return;
    engine.updateCardSize(fullId, w, h, castShadow);
  }, [w, h, castShadow, fullId, engine, viewport.narrow]);

  // Animate pose changes (intra-route depth shifts like Mugshot Wall receding behind Rap-Sheet!)
  const firstPoseRef = useRef(true);
  useEffect(() => {
    if (firstPoseRef.current) {
      firstPoseRef.current = false;
      return;
    }
    if (!engine || !mountedRef.current || viewport.narrow) return;
    if (routeCtx?.mode === "leave") return;
    engine.animate(fullId, makePose(pose), moveMs, moveDelay, moveEase);
  }, [poseKey]);

  // Trigger exit choreography when routeCtx flips to "leave"
  useEffect(() => {
    if (!engine || !mountedRef.current || viewport.narrow) return;
    if (routeCtx?.mode !== "leave" || !routeCtx.spec) return;
    const target = makePose(pose);
    const exitInfo = routeCtx.spec.exit({ id, i: indexRef.current, target, w, h });
    engine.animate(fullId, exitInfo.pose, exitInfo.dur, exitInfo.delay, exitInfo.ease);
  }, [routeCtx?.mode]);

  const isLeaving = routeCtx?.mode === "leave";

  return (
    <div
      ref={elRef}
      data-card={id}
      data-off={isLeaving ? "1" : undefined}
      role={label ? "region" : undefined}
      aria-label={label}
      aria-hidden={isLeaving || undefined}
      onClick={onClick}
      className={`stage-card ${className}`}
      style={{
        pointerEvents: isLeaving || !interactive ? "none" : "auto",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export { ROUTES };
