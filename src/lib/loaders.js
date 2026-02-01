import { defer } from "react-router-dom";
import apiRequest from "./apiRequest";

//qu'est-ce qu'on passe en parametre, donc comprendre les parametres passés
export const singlePageLoader = async ({ request, params }) => {
  //ca implemente getPost
  const res = await apiRequest("/posts/" + params.id);
  return res.data;
};


//=================================================================================
export const listPageLoader_AVANT = async ({ request, params }) => {
  /* console.log(request) */
     //on a ici une requête parametrée
  const query = request.url.split("?")[1]; 
  /* console.log(query) */
  const res = await apiRequest("/posts?" + query);
  return res.data

  /* const postPromise = apiRequest("/posts?" + query);
  return defer({
    postResponse: postPromise,
  }); */
};


//comprendre ce sysyeme de defer dans react, quel est son importance ?
// voir dans listPage comment on l'implemente avec suspense
/*   pourquoi l'utiliser et quand l'utiliser et ca gere quoi egalement 
et comment appliquer du style dessus pour peut être faire du chargement en squellete
et comment mettre de console.log pour debuguer
<Suspense fallback={<p>Loading...</p>}>
            <Await
              resolve={data.postResponse}
              errorElement={<p>Error loading posts!</p>}
            >
              {(postResponse) =>
                postResponse.data.map((post) => (
                  <Card key={post.id} item={post} />
                ))
              }
            </Await>
          </Suspense>
*/
export const listPageLoader = async ({ request, params }) => {
  const query = request.url.split("?")[1];
  const postPromise = apiRequest("/posts?" + query);
  return defer({
    postResponse: postPromise,
  });
};






//=================================================================================
export const profilePageLoader = async () => {
  
//    res.status(200).json({ userPosts, savedPosts }); 
//COmment logguer à partir d'ici pour voir si on reçois bien les données
  const postPromise = apiRequest("/users/profilePosts");
  const chatPromise = apiRequest("/chats");  // Donc on recuperer les derniers messages de chaque chat
  return defer({
    postResponse: postPromise,
    chatResponse: chatPromise,
  });
};
