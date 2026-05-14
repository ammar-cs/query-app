const missions = [
  {
    id: 1,
    title: "Distributed Database Issues",
    unlocked: true,
    flashcards: [
      {
        q: "What is a Distributed Database?",
        a: "A collection of multiple logically related databases distributed over a network, managed by a DDBMS that makes distribution transparent to the user."
      },
      {
        q: "What are the three ways a relation can be fragmented?",
        a: "Horizontal fragmentation (rows by selection condition), Vertical fragmentation (columns by projection), and Mixed/Hybrid fragmentation."
      },
      {
        q: "How do you reconstruct a horizontally fragmented relation?",
        a: "Using the UNION operation across all horizontal fragments."
      },
      {
        q: "How do you reconstruct a vertically fragmented relation?",
        a: "Using OUTER JOIN. Primary key must be included in every vertical fragment."
      },
      {
        q: "What are the three correctness rules for fragmentation?",
        a: "Completeness (every data item appears in at least one fragment), Reconstruction (can rebuild R from fragments), Disjointness (data items don't appear in multiple fragments, except primary keys in vertical)."
      },
      {
        q: "What is the key difference between Parallel and Distributed databases?",
        a: "Parallel databases are physically close with fast LANs, optimizing for performance. Distributed databases are geographically spread, optimizing for availability through data sharing. Communication cost cannot be ignored in distributed."
      },
      {
        q: "What are the three distributed database architectures?",
        a: "Shared memory (common memory), Shared disk (common disk), Shared nothing (neither). Distributed DBs usually use shared nothing."
      },
      {
        q: "What is the Semijoin strategy and why use it?",
        a: "Project only join-attribute columns of r1, ship them to S2, join with r2, ship result back. Goal: reduce data transmitted over network by sending fewer columns."
      },
      {
        q: "What are the advantages of replication?",
        a: "High availability (site failure doesn't lose data), parallel reads, reduced data transfer (local access)."
      },
      {
        q: "What are the disadvantages of replication?",
        a: "Costly updates (all replicas must be updated), complex concurrency control to prevent inconsistency."
      },
      {
        q: "What is Two-Phase Commit (2PC)?",
        a: "Phase 1: coordinator asks all participants to prepare, they vote ready/abort. Phase 2: if all vote ready, global commit is sent; if any abort or timeout, global abort. All nodes must follow global decision."
      },
      {
        q: "What is the main problem with 2PC and how does 3PC solve it?",
        a: "2PC is blocking — if coordinator crashes after prepare but before decision, participants wait indefinitely. 3PC adds a pre-commit phase so participants know the global decision direction and can proceed without the coordinator."
      },
      {
        q: "What are the four distributed locking schemes?",
        a: "Centralized locking (one lock manager), Primary Copy 2PL (one primary replica per item), Distributed 2PL with ROWA (read any, write all copies), Majority Locking (lock majority of replicas)."
      },
      {
        q: "What does ROWA stand for and when is it used?",
        a: "Read-One-Write-All. Used in Distributed 2PL — any replica can serve reads, but all replicas must be write-locked before an update."
      },
      {
        q: "What are the five concurrency/recovery problems unique to distributed databases?",
        a: "Multiple data copies consistency, individual site failure, communication link failure (network partition), distributed commit, distributed deadlock."
      }
    ],
    quizQuestions: [
      {
        q: "Which operation reconstructs a horizontally fragmented relation?",
        options: ["OUTER JOIN", "UNION", "PROJECTION", "SEMIJOIN"],
        correct: 1,
        explanation: "Horizontal fragments are subsets of rows. UNION combines them back into the full relation."
      },
      {
        q: "A distributed database typically uses which architecture?",
        options: ["Shared memory", "Shared disk", "Shared nothing", "Shared cache"],
        correct: 2,
        explanation: "Distributed databases use shared-nothing — sites don't share memory or disk, communicating only over the network."
      },
      {
        q: "In Primary Copy 2PL, what must happen before a replicated item is updated?",
        options: [
          "All copies must be write-locked",
          "Only the primary copy must be write-locked",
          "A majority of copies must be locked",
          "No locking needed"
        ],
        correct: 1,
        explanation: "Only the primary copy needs to be write-locked. Changes then propagate to slave copies afterward."
      },
      {
        q: "What problem does 3PC solve that 2PC cannot?",
        options: [
          "Distributed deadlock",
          "Network partition",
          "Blocking on coordinator failure",
          "Multiple copy inconsistency"
        ],
        correct: 2,
        explanation: "2PC blocks if the coordinator crashes mid-protocol. 3PC's pre-commit phase lets participants determine the outcome without the coordinator."
      },
      {
        q: "Which fragmentation type requires the primary key to be repeated in every fragment?",
        options: ["Horizontal", "Mixed", "Vertical", "Selective"],
        correct: 2,
        explanation: "Vertical fragments split columns. Primary key must appear in all fragments so they can be rejoined via OUTER JOIN."
      },
      {
        q: "What is the Semijoin strategy designed to minimize?",
        options: [
          "Disk accesses",
          "Number of joins",
          "Data transmitted over the network",
          "Number of sites involved"
        ],
        correct: 2,
        explanation: "Semijoin ships only join-attribute columns rather than full relations, reducing network transmission cost."
      },
      {
        q: "In 2PC, what happens if one participant votes abort?",
        options: [
          "That participant aborts, others commit",
          "Coordinator waits for a retry",
          "All participants receive a global abort",
          "The vote is ignored if majority voted commit"
        ],
        correct: 2,
        explanation: "2PC requires unanimous commit votes. A single abort vote causes the coordinator to issue global abort to all participants."
      },
      {
        q: "Which locking scheme has the highest communication cost?",
        options: [
          "Centralized locking",
          "Primary Copy 2PL",
          "Distributed 2PL",
          "Majority locking"
        ],
        correct: 2,
        explanation: "Distributed 2PL with ROWA requires locking ALL replicas for every write, generating the most inter-site messages."
      }
    ]
  },
  {
    id: 2,
    title: "Query Processing & Optimization",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 3,
    title: "Distributed Transactions",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 4,
    title: "Concurrency Control",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 5,
    title: "Recovery & Fault Tolerance",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 6,
    title: "Replication Protocols",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 7,
    title: "CAP Theorem & Consistency Models",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 8,
    title: "NoSQL & NewSQL Systems",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 9,
    title: "Distributed Storage Architectures",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  },
  {
    id: 10,
    title: "Exam Review & Integration",
    unlocked: false,
    flashcards: [],
    quizQuestions: []
  }
];
