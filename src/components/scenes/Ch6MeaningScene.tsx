import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson6PatternVsMeaning } from '../lessons/Lesson6PatternVsMeaning';

const Ch6MeaningScene: React.FC<SceneComponentProps> = ({
  experiment,
  markCompleted,
}) => {
  return (
    <Lesson6PatternVsMeaning
      seed={experiment.seed}
      onCompleteStep={markCompleted}
    />
  );
};

export default Ch6MeaningScene;
