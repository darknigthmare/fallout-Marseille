#!/usr/bin/env python3
"""Exporte les animations Quaternius UAL (CC0) en rotations globales depuis la pose en T.

    python tools/blender/build_anim.py AnimationLibrary_Godot_Standard.glb SORTIE
"""
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import common as C  # noqa: E402
import pack  # noqa: E402
from build_humans import BONES  # noqa: E402

CLIPS = ('Idle_Loop Idle_Talking_Loop Idle_Torch_Loop Walk_Loop Jog_Fwd_Loop Sitting_Idle_Loop Sitting_Talking_Loop Punch_Cross Sword_Attack Pistol_Idle_Loop '
         'Pistol_Aim_Neutral Pistol_Shoot Hit_Chest Death01 Fixing_Kneeling Interact Crouch_Idle_Loop Dance_Loop Push_Loop').split()


def source(n):
    s = n[-2:].upper().replace('_', '.') if n[-2:] in ('_l', '_r') else ''
    b = n[:-2] if s else n
    fixed = {'pelvis': 'hips', 'spine_01': 'spine.001', 'spine_02': 'spine.002', 'spine_03': 'spine.003', 'neck_01': 'neck', 'head': 'head', 'clavicle': 'shoulder',
             'upperarm': 'upper_arm', 'lowerarm': 'forearm', 'hand': 'hand', 'thigh': 'thigh', 'calf': 'shin', 'foot': 'foot', 'ball': 'toe'}
    if b in fixed:
        return 'DEF-' + fixed[b] + s
    f, k = b.split('_')
    return 'DEF-' + ('thumb' if f == 'thumb' else 'f_' + f) + '.' + k + s


C.reset()
bpy.ops.import_scene.gltf(filepath=sys.argv[1])
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
rest = {n: rig.data.bones[source(n)] for n in BONES}
inv = {n: b.matrix_local.to_quaternion().inverted() for n, b in rest.items()}
hip = rest['pelvis'].head_local.copy()
blobs, quats, moves, clips, at = [], [], [], {}, 0
for name in CLIPS:
    act = bpy.data.actions[name]
    rig.animation_data.action = act
    if getattr(act, 'slots', None):
        rig.animation_data.action_slot = act.slots[0]
    end = int(round(act.frame_range[1]))
    frames = np.linspace(act.frame_range[0], end, max(2, round((end - act.frame_range[0]) / 2) + 1))
    for f in frames:
        bpy.context.scene.frame_set(int(f), subframe=float(f % 1))
        row = []
        for n in BONES:
            q = rig.pose.bones[source(n)].matrix.to_quaternion() @ inv[n]
            q = np.array([q.x, q.z, -q.y, q.w])
            row.append(q if q[3] >= 0 else -q)
        quats.append(row)
        d = (rig.pose.bones[source('pelvis')].head - hip) / hip.z
        moves.append([d.x, d.z, -d.y])
    clips[name] = [at, len(frames), round((end - act.frame_range[0]) / bpy.context.scene.render.fps, 3)]
    at += len(frames)
g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
head = {'kind': 'anim', 'bones': BONES, 'clips': clips, 'dir': [g((b.tail_local - b.head_local).normalized()) for b in rest.values()]}
blobs = [np.round(np.array(quats) * 32767).astype('<i2').tobytes(), np.array(moves, '<f4').tobytes()]
print(pack.write(sys.argv[2], head, blobs) // 1024, 'Kio', clips)
