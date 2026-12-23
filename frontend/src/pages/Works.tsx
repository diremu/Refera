import { useParams } from 'react-router';

const Works = () => {
  const { id, type } = useParams();
  if (!id || !type) 
  // the id is sent from the server, the types will be articles, reviews, reports, books and others
  return (
    <>
      
    </>
  );
};

export default Works;
