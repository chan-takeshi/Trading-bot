  // Called only after the Google session, origin, JSON body and account scope checks.
  if (registration || route==="/account/learning") {
    const keys=Object.keys(b);
    const learning=registration && keys.length===0 ? {experience:null,goal:null} : b.learning;
    if (keys.some(key=>key!=="learning") || !learning || typeof learning!=="object" ||
        Object.keys(learning).length!==2 ||
        ![null,"new","practice","regular"].includes(learning.experience) ||
        ![null,"research","strategy","desks"].includes(learning.goal)) {
      fail(400,"Choose an available experience and learning goal, or skip.");
    }
    if (registration) {
      await db.prepare("INSERT INTO accounts(owner,experience,goal) VALUES(?,?,?) ON CONFLICT(owner) DO NOTHING")
        .bind(user,learning.experience,learning.goal).run();
    } else {
      await db.prepare("UPDATE accounts SET experience=?, goal=? WHERE owner=?")
        .bind(learning.experience,learning.goal,user).run();
    }
    return outcome(accountState(await accountFor(db,user),scope));
  }
