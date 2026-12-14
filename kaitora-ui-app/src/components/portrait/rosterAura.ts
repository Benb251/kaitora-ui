import { attachLights, Shape, type Lights } from './rosterLight';
import type { rigRoster } from './rosterIdle';

function ayame({ focus, left, right }: Lights) {
  // The two arcs rise from opposite lips of the crescent.
  focus.stroke([[413,359],[421,276],[457,243],[512,227]],9,1.14);
  focus.stroke([[483,342],[550,329],[568,292],[550,230],[580,193]],8,1.1,.08);
  focus.stroke([[415,305,-12],[429,327],[509,318,14],[571,266,8],[580,221],[555,216,-10]],7,1.5,.14,Shape.spiral);
  focus.stroke([[443,352],[526,312,12],[565,261],[557,249]],4,1.1,.17,Shape.spiral);
  focus.spark(Shape.jewel,499,276,58);
  focus.spark(Shape.glint,512,227,19,1,.6);
  focus.spark(Shape.glint,579,194,24,1,.26);
  left.stroke([[185,245],[125,205],[84,151],[82,97]],7,.67,.23);
  right.stroke([[446,445],[500,505],[546,561]],7,.56,.41);
  for (const [x,y,r,s] of [[100,114,17,.55],[146,180,22,.26],[60,320,10,.89],[460,221,17,.63],[545,334,12,.15],[526,493,16,.72],[546,593,12,.35]]) {
    (x < 200 ? left : y > 420 ? right : focus).spark(Shape.feather,x,y,r,1,s);
  }
}

function yukina({ focus, head, left }: Lights) {
  focus.stroke([[536,410],[510,378],[526,335],[486,267],[443,207],[442,174]],10,1.3);
  focus.stroke([[536,410],[498,445],[508,480],[474,524],[399,581],[393,610]],10,1.3);
  focus.stroke([[431,378],[451,215]],5,1.1,.08);
  focus.spark(Shape.jewel,535,410,40);
  for (const [x,y] of [[443,176],[394,607],[541,292],[512,495]]) focus.spark(Shape.glint,x,y,17,1.3,y/133);
  head.stroke([[251,180],[211,158],[151,69],[148,36]],8,.77,.06);
  head.stroke([[320,180],[368,151],[426,68],[424,35]],8,.77,.06);
  head.spark(Shape.jewel,287,182,30,.84);
  left.spark(Shape.glint,210,214,23,.89);
  for (const [x,y,r,s] of [[180,152,10,.02],[131,92,9,.53],[361,114,10,.61],[502,232,11,.78],[565,327,8,.04],[552,497,12,.39],[461,561,9,.87]]) {
    (x<390 ? head : focus).spark(Shape.leaf,x,y,r,1,s);
  }
}

function kagetsura({ focus, right }: Lights) {
  focus.stroke([[113,115],[80,199],[108,240],[167,245],[187,317]],11,1.28);
  focus.stroke([[174,225],[218,171],[199,124],[156,99],[142,40]],10,1.2,.05);
  focus.spark(Shape.jewel,141,169,63);
  focus.spark(Shape.glint,113,121,20,1.2,.3);
  focus.spark(Shape.glint,143,51,20,1.2,.67);
  // The fan of silk converges above her palm and moves as one with her wrist.
  const hub: [number,number] = [461,235];
  const web = [[466,294],[395,263],[409,202],[453,172],[504,187],[530,241],[491,309]];
  for (const [i,[x,y]] of web.entries()) {
    right.stroke([hub,[x,y]],3.6,1.27,i*.15,Shape.thread);
    if (i === 0) continue;
    const [px,py] = web[i-1];
    for (const r of [.42,.74]) {
      right.stroke([[461+(px-461)*r,235+(py-235)*r],[461+((px+x)/2-461)*r*.83,235+((py+y)/2-235)*r*.83],
        [461+(x-461)*r,235+(y-235)*r]],3,.99,.14*i+r,Shape.thread);
    }
    if (i < 6) right.spark(Shape.dew,461+(x-461)*.74,235+(y-235)*.74,11,1,.23*i);
  }
  right.spark(Shape.webCore,461,235,31,1,.32);
}

export function attachRosterAura(id: string, anchors: ReturnType<typeof rigRoster>['anchors']) {
  if (id === 'ayame') return attachLights(anchors, ayame, [.92,.14,.57], [1.,.72,.37]);
  if (id === 'yukina') return attachLights(anchors, yukina, [.0,.64,.6], [.47,1.,.81]);
  return attachLights(anchors, kagetsura, [.59,.03,.64], [1.,.38,.69]);
}
