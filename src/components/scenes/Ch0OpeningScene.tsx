import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson0OpeningQuestion } from '../lessons/Lesson0OpeningQuestion';

const Ch0OpeningScene: React.FC<SceneComponentProps> = ({
  markCompleted,
  goNext,
}) => {
  return (
    <Lesson0OpeningQuestion
      onCompleteStep={markCompleted}
      onStartJourney={goNext}
    />
  );
};

export default Ch0OpeningScene;
