export type PoseCriterion = {
  /** Name of the criterion, e.g., 'left elbow angle' */
  name: string;
  /** Array of three keypoints defining the angle (joint in the middle) */
  points: [keyof PoseKeypoints, keyof PoseKeypoints, keyof PoseKeypoints];
  /** Allowed deviation from the target angle in degrees */
  tolerance: number;
  /** Target angle in degrees */
  target: number;
};

export type PoseReference = {
  /** Exercise identifier matching Exercise.id */
  exerciseId: string;
  /** List of validation criteria */
  criteria: PoseCriterion[];
};

/** Simple placeholder data – extend with real values for each exercise */
export const poseReferenceData: PoseReference[] = [
  {
    exerciseId: "push-up",
    criteria: [
      {
        name: "left elbow angle",
        points: ["left_shoulder", "left_elbow", "left_wrist"],
        target: 90,
        tolerance: 20,
      },
      {
        name: "right elbow angle",
        points: ["right_shoulder", "right_elbow", "right_wrist"],
        target: 90,
        tolerance: 20,
      },
    ],
  },
  {
    exerciseId: "squat",
    criteria: [
      {
        name: "knee angle",
        points: ["hip", "knee", "ankle"],
        target: 90,
        tolerance: 20,
      },
    ],
  },
];

/** Keypoint type matching the pose‑detection model output */
export type PoseKeypoints = {
  nose: number[];
  left_eye: number[];
  right_eye: number[];
  left_ear: number[];
  right_ear: number[];
  left_shoulder: number[];
  right_shoulder: number[];
  left_elbow: number[];
  right_elbow: number[];
  left_wrist: number[];
  right_wrist: number[];
  left_hip: number[];
  right_hip: number[];
  left_knee: number[];
  right_knee: number[];
  left_ankle: number[];
  right_ankle: number[];
};
