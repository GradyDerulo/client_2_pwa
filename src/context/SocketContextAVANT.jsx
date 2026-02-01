import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { AuthContext } from "./AuthContext";

export const SocketContext = createContext();

export const SocketContextProvider = ({ children }) => {
  const { currentUser } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);


  useEffect(() => {
    setSocket(io("http://localhost:4000"));  //TRES IMPPORTANT POUR QUE çA FONCTIONNE
  }, []);

  useEffect(() => {
  currentUser && socket?.emit("newUser", currentUser._id);
  }, [currentUser, socket]);
   /* {
    newUser:
    
      userId: "696ed0a134697cea71dbc31e", _id de l'utilisateur 
      socketOd: "ddddddddddddddddddddd"  id du socket
 } */

      

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
};
