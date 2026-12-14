import { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, Vector3 } from "three";

// One owned HTML element per anchor. No secondary React roots survive a scene change.
export function Label({
  text,
  action,
  radius = 0,
  disabled = false,
}: {
  text: string;
  action: () => void;
  radius?: number;
  disabled?: boolean;
}) {
  const anchor = useRef<Group>(null!),
    button = useRef<HTMLButtonElement | null>(null),
    pt = useRef(new Vector3());
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    const el = document.createElement("button");
    button.current = el;
    el.style.cssText =
      "position:absolute;left:0;top:0;z-index:1;visibility:hidden";
    gl.domElement.parentElement!.appendChild(el);
    return () => {
      el.remove();
      button.current = null;
    };
  }, [gl]);
  useLayoutEffect(() => {
    const el = button.current!;
    el.className = radius ? "planet" : "marker";
    el.disabled = disabled;
    el.textContent = text;
    el.onclick = action;
  });
  useFrame(({ size, camera }) => {
    if (!button.current) return;
    const v = anchor.current.getWorldPosition(pt.current).project(camera);
    const el = button.current;
    const hide = Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || Math.abs(v.z) > 1;
    el.style.visibility = hide ? "hidden" : "visible";
    if (!hide) {
      const offset = radius ? camera.zoom * radius + 18 : 0;
      el.style.transform =
        "translate3d(" +
        Math.round((1 + v.x) * size.width * 0.5) +
        "px," +
        Math.round((1 - v.y) * size.height * 0.5 + offset) +
        "px,0) translate(-50%,-50%)";
    }
  });
  return <group ref={anchor} position-y={radius ? 0 : 1.28} />;
}
