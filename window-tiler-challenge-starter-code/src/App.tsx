import { useState, useRef } from "react";
type SnapSide = "top" | "bottom" | "left" | "right";
type Win = {id: number; x: number; y: number; w: number; h: number; color: string; z: number; snap?: { side: SnapSide; parent?: number };
  origX: number; origY: number; origW: number; origH: number; children?: number[];};
  const randColor = () =>`hsl(${Math.floor(Math.random() * 360)},70%,70%)`;
  const randPos = (w: number, h: number) => ({x: Math.random() * (window.innerWidth - w),y: Math.random() * (window.innerHeight - h),});
  export default function App() {
  const [wins, setWins] = useState<Win[]>([]);
  const [drag, setDrag] = useState<{ id: number; offX: number; offY: number;} | null>(null);
  const [snapIndicator, setSnapIndicator] = useState<{x: number; y: number; w: number; h: number;} | null>(null);
  const nextId = useRef(1);
  const zTop = useRef(1);
  const bringFront = (id: number) =>
    setWins((p) =>
      p.map((w) => (w.id === id ? { ...w, z: ++zTop.current } : w)));
  const addWin = () => {
    const w = 300,  h = 200,  pos = randPos(w, h);
    setWins((p) => [ ...p,
      {id: nextId.current++, w,  h, ...pos, origX: pos.x,origY: pos.y, origW: w, origH: h, color: randColor(), z: ++zTop.current, children: [],},]);};
  const snapWithParent = ( win: Win, parent: Win, side: SnapSide ): { updatedParent: Win; snappedWin: Win } => {
    const px = parent.x;
    const py = parent.y;
    const pw = parent.w;
    const ph = parent.h;
    const isVerticalSplit = pw > ph;
    if (isVerticalSplit) {
      const halfW = pw / 2;
      if (side === "left") {
        return {updatedParent: {  ...parent,  x: px + halfW,  w: halfW,  y: py, h: ph, children: [...(parent.children || []), win.id]},
          snappedWin: { ...win, x: px, y: py, w: halfW,  h: ph, snap: { side, parent: parent.id }, z: ++zTop.current,children: [],},};
      } else { return {updatedParent: {  ...parent,  w: halfW,  y: py, x: px,  h: ph,children: [...(parent.children || []), win.id]},
          snappedWin: { ...win,  x: px + halfW,y: py,  w: halfW, h: ph, snap: { side, parent: parent.id }, z: ++zTop.current, children: [],},};}
    } else {
      const halfH = ph / 2;
      if (side === "top") {
        return { updatedParent: {  ...parent,    y: py + halfH,    h: halfH,  x: px, w: pw, children: [...(parent.children || []), win.id] },
          snappedWin: {...win,y: py,x: px,h: halfH,w: pw,snap: { side, parent: parent.id },z: ++zTop.current,children: [],},};
      } else {
        return { updatedParent: { ...parent, h: halfH,x: px,y: py,w: pw,children: [...(parent.children || []), win.id]},
          snappedWin: {...win,y: py + halfH,x: px,h: halfH,w: pw,snap: { side, parent: parent.id },z: ++zTop.current,children: [],},};}}};
  const checkSnapEdge = (w: Win) => {
    const margin = 30;
    if (w.x < margin) return "left" as SnapSide;
    if (w.x + w.w > window.innerWidth - margin) return "right" as SnapSide;
    if (w.y < margin) return "top" as SnapSide;
    if (w.y + w.h > window.innerHeight - margin) return "bottom" as SnapSide;
    return null;};
  const findParentSnapWindow = (w: Win, windows: Win[]) => {
    if (drag?.id === w.id) return null;
    return windows.find( (t) =>
        t.id !== w.id &&
        t.snap !== undefined &&
        w.x >= t.x &&
        w.x <= t.x + t.w &&
        w.y >= t.y &&
        w.y <= t.y + t.h);};
  const updateSnapIndicator = (w: Win) => {
    const parentCandidate = findParentSnapWindow(w, wins);
    if (parentCandidate) {
      let side: SnapSide;
      if (parentCandidate.w > parentCandidate.h) {
        side = w.x < parentCandidate.x + parentCandidate.w / 2 ? "left" : "right";
      } else {
        side = w.y < parentCandidate.y + parentCandidate.h / 2 ? "top" : "bottom";}
      const { snappedWin } = snapWithParent(w, parentCandidate, side);
      setSnapIndicator({x: snappedWin.x, y: snappedWin.y, w: snappedWin.w, h: snappedWin.h});
      return;}
    const edgeSide = checkSnapEdge(w);
    if (edgeSide) {
      const parentOnEdge = wins.find((win) => {
        if (win.snap?.side !== edgeSide || win.id === w.id) return false;
        if (edgeSide === "left" || edgeSide === "right") {
          return !(w.y + w.h <= win.y || w.y >= win.y + win.h);
        } else {
          return !(w.x + w.w <= win.x || w.x >= win.x + win.w);  }});
      if (parentOnEdge) {
        const { snappedWin } = snapWithParent( w, parentOnEdge,edgeSide );
        setSnapIndicator({x: snappedWin.x, y: snappedWin.y, w: snappedWin.w, h: snappedWin.h});
        return;
      } else {
        let snapArea = {x: 0, y: 0, w: 0, h: 0};
        switch (edgeSide) {
          case "left": snapArea = {x: 0, y: 0,  w: window.innerWidth / 2,   h: window.innerHeight};
            break;
          case "right": snapArea = {x: window.innerWidth / 2, y: 0,  w: window.innerWidth / 2,  h: window.innerHeight};
            break;
          case "top": snapArea = {x: 0, y: 0,  w: window.innerWidth, h: window.innerHeight / 2};
            break;
          case "bottom": snapArea = {x: 0,y: window.innerHeight / 2, w: window.innerWidth, h: window.innerHeight / 2};
            break;}
        setSnapIndicator(snapArea);
        return;}}
    setSnapIndicator(null);};
  const moveDrag = (e: React.MouseEvent) => {
    if (!drag) return;
    setWins((p) =>
      p.map((w) => {
        if (w.id === drag.id) {
          const updatedWin = { ...w, x: e.clientX - drag.offX, y: e.clientY - drag.offY };
          updateSnapIndicator(updatedWin);
          return updatedWin;  }
        return w;  }));};
  const endDrag = () => {
    if (!drag) return;
    setSnapIndicator(null);
    setWins((p) => {
      const w = p.find((x) => x.id === drag.id)!;
      const parentCandidate = findParentSnapWindow(w, p);
      if (parentCandidate) {
        let side: SnapSide;
        if (parentCandidate.w > parentCandidate.h) {
          side = w.x < parentCandidate.x + parentCandidate.w / 2 ? "left" : "right";
        } else { side = w.y < parentCandidate.y + parentCandidate.h / 2 ? "top" : "bottom";}
        const { updatedParent, snappedWin } = snapWithParent(w, parentCandidate, side);
        return p.map((x) => {
          if (x.id === updatedParent.id) return updatedParent;
          if (x.id === w.id) return snappedWin;
          return x;});}
      const edgeSide = checkSnapEdge(w);
      if (edgeSide) {  let updatedWins = [...p];
        const parentOnEdge = p.find((win) => {
          if (win.snap?.side !== edgeSide || win.id === w.id) return false;
          if (edgeSide === "left" || edgeSide === "right") {
            return !(w.y + w.h <= win.y || w.y >= win.y + win.h);
          } else { return !(w.x + w.w <= win.x || w.x >= win.x + win.w);  }});
        if (parentOnEdge) {
          const { updatedParent, snappedWin } = snapWithParent( w, parentOnEdge,edgeSide );
          updatedWins = updatedWins.map((x) => {
            if (x.id === updatedParent.id) return updatedParent;
            if (x.id === w.id) return snappedWin;
            return x;});
          return updatedWins;
        } else {
          let snapWin: Win = {  ...w,  snap: { side: edgeSide },   z: ++zTop.current,children: [] };
          switch (edgeSide) {
            case "left":
              snapWin = {  ...snapWin, x: 0, y: 0,  w: window.innerWidth / 2,   h: window.innerHeight,  };
              break;
            case "right":
              snapWin = { ...snapWin, x: window.innerWidth / 2, y: 0,  w: window.innerWidth / 2,  h: window.innerHeight,};
              break;
            case "top":
              snapWin = {...snapWin, x: 0, y: 0,  w: window.innerWidth, h: window.innerHeight / 2,};
              break;
            case "bottom":
              snapWin = {...snapWin,x: 0,y: window.innerHeight / 2, w: window.innerWidth, h: window.innerHeight / 2,};
              break;}
          return p.map((x) => (x.id === w.id ? snapWin : x));}}
      return p.map((x) =>
        x.id === w.id ? { ...w, snap: undefined, z: ++zTop.current } : x   );});
    setDrag(null);};
  const startDrag = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    bringFront(id);
    const win = wins.find((w) => w.id === id)!;
    if (win.snap) {
      const mouseX = e.clientX;
      const mouseY = e.clientY;
      const newX = mouseX - win.origW / 2;
      const newY = mouseY - 30; // Offset by title bar height
      setWins((p) =>
        p.map((w) => {
          if (win.snap?.parent && w.id === win.snap.parent) {
            return {  ...w,   children: (w.children || []).filter(childId => childId !== id)  };}
          if (w.id === id) {
            return {...w, snap: undefined, x: newX, y: newY,  w: w.origW, h: w.origH, z: ++zTop.current,children: [],};}
          return w;}));
      setDrag({id, offX: win.origW / 2, offY: 30,});
    } else {  setDrag({id,
        offX: e.clientX - win.x,
        offY: e.clientY - win.y,});}};
        const closeWin = (id: number) => {
          setWins((p) => {
            const windowToClose = p.find(w => w.id === id);
            if (!windowToClose) return p;
            let updatedWindows = [...p];
            let windowToExpand: Win | null = null;
            let direction: SnapSide | null = null;
            if (windowToClose.snap?.parent) {
              const parent = updatedWindows.find(w => w.id === windowToClose.snap?.parent);
              if (parent && parent.w === windowToClose.w && parent.h === windowToClose.h) {
                windowToExpand = parent;   }    }
            if (!windowToExpand && windowToClose.children && windowToClose.children.length > 0) {
              for (const childId of windowToClose.children) {
                const child = updatedWindows.find(w => w.id === childId);
                if (child && child.w === windowToClose.w && child.h === windowToClose.h) {
                  windowToExpand = child;
                  break; }   }   }
            if (windowToExpand) {
              const isVertical = windowToExpand.x === windowToClose.x && windowToExpand.w === windowToClose.w;
              const isHorizontal = windowToExpand.y === windowToClose.y && windowToExpand.h === windowToClose.h;
              let expandedWindow = { ...windowToExpand };
              if (isVertical) {
                if (windowToClose.y < windowToExpand.y) { direction = "top";  expandedWindow.y = windowToClose.y;
                } else {  direction = "bottom";}
                expandedWindow.h = windowToClose.h + windowToExpand.h;
              } else if (isHorizontal) {
                if (windowToClose.x < windowToExpand.x) {
                  direction = "left";
                  expandedWindow.x = windowToClose.x;
                } else {  direction = "right"; }
                expandedWindow.w = windowToClose.w + windowToExpand.w;  }
              if (windowToClose.snap?.parent) {
                expandedWindow.children = (expandedWindow.children || []).filter(childId => childId !== id);
              } else if (windowToClose.children) {  expandedWindow.children = windowToClose.children.filter(childId => childId !== windowToExpand!.id); expandedWindow.snap = windowToClose.snap;  }
              updatedWindows = updatedWindows.map(w => w.id === expandedWindow.id ? expandedWindow : w);
            }return updatedWindows.filter(w => w.id !== id); }); };
  return (
    <div className="w-screen h-screen bg-gray-100 overflow-hidden relative select-none"
      onMouseMove={moveDrag} onMouseUp={endDrag}>
      {snapIndicator && (
        <div style={{left: snapIndicator.x,top: snapIndicator.y,width: snapIndicator.w,height: snapIndicator.h,zIndex: 999998,}}
          className="absolute border-2 border-blue-400 bg-blue-200 bg-opacity-30 pointer-events-none"> </div>)}
      {wins.map((w) => (
        <div key={w.id} style={{left: w.x,top: w.y,width: w.w,height: w.h, backgroundColor: w.color,zIndex: w.z, transition: drag?.id === w.id
                ? "none"
                : "left 0.3s ease, top 0.3s ease, width 0.3s ease, height 0.3s ease",
            cursor: drag?.id === w.id ? "grabbing" : "grab",}}
          className="absolute rounded shadow-lg border border-gray-400 flex flex-col">
          <div className="h-8 bg-gray-800 text-white flex justify-between items-center px-2 cursor-grab"onMouseDown={(e) => startDrag(e, w.id)}>
            <span>Node {w.id}</span>
            <button onMouseDown={(e) => {e.stopPropagation();}}  onClick={(e) => {e.stopPropagation();closeWin(w.id);}}className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white font-bold flex items-center justify-center text-sm" title="Close window">×</button> </div>
          <div className="flex-1 p-2 text-sm text-gray-900 select-text"> Content {w.id}</div></div>))}
      <button onClick={addWin}style={{ zIndex: 999999 }}className="fixed bottom-4 right-4 w-12 h-12 rounded-full bg-black text-white text-2xl flex items-center justify-center shadow-lg"title="Add window">+</button></div>);}